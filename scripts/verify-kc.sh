#!/usr/bin/env bash
# Installs a generated theme on a real Keycloak and checks what it serves.
#
#   scripts/verify-kc.sh KC_VERSION [classic|v2] [dir|jar]
#
# Builds the theme with scripts/build-theme.js (the studio's own code), starts the official image
# with it (a mounted themes folder, or the JAR in providers/ plus `kc.sh build`), selects it as the
# login theme of a realm, and asserts on the sign-in pages: the stylesheet is linked and served,
# the reworded texts show, the markup our CSS targets is there, nothing 4xx/5xx. Exit 0 = compatible.
set -euo pipefail

VERSION="${1:?usage: verify-kc.sh KC_VERSION [classic|v2] [dir|jar]}"
BASE="${2:-v2}"
PACK="${3:-dir}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${KC_PORT:-$((20000 + RANDOM % 5000))}"
NAME="kc-verify-$$"
TMP="$(mktemp -d)"
THEME=verifytheme
BASEURL="http://localhost:$PORT"
REALM=demo
fail=0
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT
ok()  { echo "  ok    $*"; }
bad() { echo "  FAIL  $*"; fail=1; }

echo "== Keycloak $VERSION, base $BASE, packaging $PACK"
mkdir -p "$TMP/themes"
LOGIN_BTN="Don't Verify {x}"  # an apostrophe and a brace: Keycloak runs messages through MessageFormat
# 1x1 PNG logo so the image path is exercised too
LOGO='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
cat >"$TMP/model.json" <<JSON
{"name":"$THEME","base":"$BASE","logo":{"data":"$LOGO","dark":"$LOGO","height":48},"favicon":"$LOGO","layout":"split",
 "place":{"desktop":{"card":{"x":30,"y":10,"size":520}},"mobile":{"logo":{"x":0,"y":8,"size":40}}},
 "texts":{"fr":{"doLogIn":"Entrer maintenant"}},
 "card":{"border":2,"padding":44},"banner":{"style":"solid","collapsible":true},"tooltip":{"style":"accent"}}
JSON

if [ "$PACK" = jar ]; then
  node "$ROOT/scripts/build-theme.js" --model "$TMP/model.json" --text "doLogIn=$LOGIN_BTN" --jar "$TMP/$THEME.jar" >/dev/null
  chmod a+r "$TMP/$THEME.jar"
  docker create --name "$NAME" -p "$PORT:8080" -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin -e KEYCLOAK_ADMIN=admin -e KEYCLOAK_ADMIN_PASSWORD=admin \
    --entrypoint /bin/bash "quay.io/keycloak/keycloak:$VERSION" -c '/opt/keycloak/bin/kc.sh build >/dev/null 2>&1; exec /opt/keycloak/bin/kc.sh start-dev' >/dev/null
  docker cp "$TMP/$THEME.jar" "$NAME:/opt/keycloak/providers/$THEME.jar"
  docker start "$NAME" >/dev/null
else
  node "$ROOT/scripts/build-theme.js" --model "$TMP/model.json" --text "doLogIn=$LOGIN_BTN" --dir "$TMP/themes" >/dev/null
  chmod -R a+rX "$TMP/themes"
  docker run -d --name "$NAME" -p "$PORT:8080" -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin -e KEYCLOAK_ADMIN=admin -e KEYCLOAK_ADMIN_PASSWORD=admin \
    -v "$TMP/themes/$THEME:/opt/keycloak/themes/$THEME:ro" "quay.io/keycloak/keycloak:$VERSION" start-dev >/dev/null
fi

for _ in $(seq 1 120); do curl -sf "$BASEURL/realms/master" >/dev/null && break; sleep 2; done
curl -sf "$BASEURL/realms/master" >/dev/null || { docker logs "$NAME" 2>&1 | tail -20; bad "Keycloak did not start"; exit 1; }

# Images before 26.0 read KEYCLOAK_ADMIN*, later ones KC_BOOTSTRAP_ADMIN_*: both are set above.
TOKEN=$(curl -s -d client_id=admin-cli -d username=admin -d password=admin -d grant_type=password "$BASEURL/realms/master/protocol/openid-connect/token" | jq -r '.access_token // empty')
[ -n "$TOKEN" ] || { bad "could not get an admin token"; exit 1; }
api() { local m=$1 p=$2; shift 2; curl -s -o /dev/null -w '%{http_code}' -X "$m" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' "$BASEURL/admin/realms$p" "$@"; }

code=$(api POST "" -d "{\"realm\":\"$REALM\",\"enabled\":true,\"registrationAllowed\":true,\"resetPasswordAllowed\":true,\"loginTheme\":\"$THEME\",\"sslRequired\":\"none\",\"internationalizationEnabled\":true,\"supportedLocales\":[\"en\",\"fr\"],\"defaultLocale\":\"en\"}")
[ "$code" = 201 ] && ok "realm created with login theme $THEME" || bad "realm create returned $code"
api POST "/$REALM/clients" -d '{"clientId":"preview","publicClient":true,"standardFlowEnabled":true,"redirectUris":["*"]}' >/dev/null

# the theme must be listed by the server
THEMES=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASEURL/admin/realms/$REALM/../serverinfo" 2>/dev/null | jq -r '.themes.login[]?.name' 2>/dev/null || true)
[ -z "$THEMES" ] && THEMES=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASEURL/admin/serverinfo" | jq -r '.themes.login[]?.name')
echo "$THEMES" | grep -qx "$THEME" && ok "theme listed in serverinfo" || bad "theme not listed in serverinfo"

JAR="$TMP/jar"
AUTH="$BASEURL/realms/$REALM/protocol/openid-connect/auth?client_id=preview&response_type=code&scope=openid&redirect_uri=$BASEURL/cb"
check_page() { # label file
  local label=$1 f=$2
  grep -q "/login/$THEME/css/theme.css" "$f" && ok "$label links theme.css" || bad "$label does not link theme.css"
  if [ "$BASE" = v2 ]; then
    grep -q 'pf-v5-c-login__main' "$f" && ok "$label has the PatternFly 5 markup the CSS targets" || bad "$label lacks pf-v5-c-login__main"
  else
    grep -q 'card-pf' "$f" && ok "$label has the classic markup the CSS targets" || bad "$label lacks card-pf"
  fi
}

curl -s -L -c "$JAR" -b "$JAR" "$AUTH" -o "$TMP/login.html" -w '%{http_code}\n' | grep -q 200 && ok "login page 200" || bad "login page not 200"
check_page "login page" "$TMP/login.html"
grep -qE "Don(&#39;|\')t Verify \{x\}" "$TMP/login.html" && ok "reworded text (doLogIn) is shown, apostrophe and brace intact" || bad "reworded text missing or mangled"
grep -q 'id="kc-header-wrapper"' "$TMP/login.html" && ok "header element the logo CSS targets is present" || bad "#kc-header-wrapper missing"

CSSURL=$(grep -o 'href="[^"]*/login/'"$THEME"'/css/theme.css[^"]*"' "$TMP/login.html" | head -1 | sed 's/^href="//; s/"$//; s/&amp;/\&/g')
code=$(curl -s -o "$TMP/theme.css" -w '%{http_code}' "$BASEURL$CSSURL")
[ "$code" = 200 ] && ok "theme.css served" || bad "theme.css returned $code"
grep -q -- '--kts-primary' "$TMP/theme.css" && ok "theme.css is ours" || bad "theme.css content unexpected"
LOGOURL=$(grep -o 'url("[^"]*logo\.png")' "$TMP/theme.css" | head -1 | sed 's/^url("//; s/")$//')
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASEURL${CSSURL%/css/*}/css/$LOGOURL")
[ "$code" = 200 ] && ok "logo image served through the stylesheet's relative URL" || bad "logo returned $code"

# the theme's script (light/dark switch) is loaded through the `scripts` theme property, and served
grep -q "/login/$THEME/js/theme-switch.js" "$TMP/login.html" && ok "theme-switch.js is linked" || bad "theme-switch.js is not linked"
JSURL=$(grep -o 'src="[^"]*/login/'"$THEME"'/js/theme-switch.js[^"]*"' "$TMP/login.html" | head -1 | sed 's/^src="//; s/"$//; s/&amp;/\&/g')
code=$(curl -s -o "$TMP/switch.js" -w '%{http_code}' "$BASEURL$JSURL")
[ "$code" = 200 ] && grep -q "kts-scheme" "$TMP/switch.js" && ok "theme-switch.js served" || bad "theme-switch.js returned $code"
# collapsible banner script (loaded through the same `scripts` property) and the card/banner/tooltip CSS
grep -q "/login/$THEME/js/theme-banner.js" "$TMP/login.html" && ok "theme-banner.js is linked" || bad "theme-banner.js is not linked"
BURL=$(grep -o 'src="[^"]*/login/'"$THEME"'/js/theme-banner.js[^"]*"' "$TMP/login.html" | head -1 | sed 's/^src="//; s/"$//; s/&amp;/\&/g')
code=$(curl -s -o "$TMP/banner.js" -w '%{http_code}' "$BASEURL$BURL")
[ "$code" = 200 ] && grep -q "kts-banner-toggle" "$TMP/banner.js" && ok "theme-banner.js served" || bad "theme-banner.js returned $code"
cp "$TMP/banner.js" "$TMP/banner.cjs"; node --check "$TMP/banner.cjs" && ok "theme-banner.js parses" || bad "theme-banner.js does not parse"
grep -q -- '--kts-card-pad:44px' "$TMP/theme.css" && grep -q 'data-kts-collapsed' "$TMP/theme.css" && grep -q 'kts-tip-bg' "$TMP/theme.css" && ok "card, banner and tooltip rules present" || bad "card/banner/tooltip rules missing"
node --check "$TMP/switch.js" 2>/dev/null || { cp "$TMP/switch.js" "$TMP/switch.cjs"; node --check "$TMP/switch.cjs"; } && ok "theme-switch.js parses" || bad "theme-switch.js does not parse"

# layout CSS, dark logo and per-device media queries reached the stylesheet
grep -q '@media (min-width:768px)' "$TMP/theme.css" && grep -q 'transform:translate(30px,10px)' "$TMP/theme.css" && ok "layout CSS present" || bad "layout CSS missing"
grep -q 'logo-dark.png' "$TMP/theme.css" && ok "dark logo referenced" || bad "dark logo missing"

# the favicon override: same file name as the parent's, so Keycloak must serve ours
ICON=$(grep -o 'href="[^"]*favicon\.ico[^"]*"' "$TMP/login.html" | head -1 | sed 's/^href="//; s/"$//; s/&amp;/\&/g')
curl -s "$BASEURL$ICON" -o "$TMP/icon.bin"; cmp -s "$TMP/icon.bin" <(printf '%s' "$LOGO" | sed 's/^data:image\/png;base64,//' | base64 -d) && ok "favicon is ours (parent's overridden)" || bad "favicon is not ours"

# a second language: texts reworded for fr show on the French page
curl -s -L -c "$TMP/jar-fr" -b "$TMP/jar-fr" "$AUTH&ui_locales=fr" -o "$TMP/login-fr.html"
grep -q "Entrer maintenant" "$TMP/login-fr.html" && ok "French wording is shown on the French page" || bad "French wording missing"
grep -q "$LOGIN_BTN" "$TMP/login-fr.html" && bad "English wording leaked into the French page" || ok "English wording stays on English only"

# the parent stylesheet must still be loaded: dropping it would unstyle every page
if [ "$BASE" = v2 ]; then grep -q 'css/styles.css' "$TMP/login.html" && ok "parent styles.css still linked" || bad "parent styles.css dropped"
else grep -q 'css/login.css' "$TMP/login.html" && ok "parent login.css still linked" || bad "parent login.css dropped"; fi

# other pages: registration and reset credentials
REG=$(grep -o 'href="[^"]*registration[^"]*"' "$TMP/login.html" | head -1 | sed 's/^href="//; s/"$//; s/&amp;/\&/g')
if [ -n "$REG" ]; then curl -s -L -b "$JAR" -c "$JAR" "$BASEURL$REG" -o "$TMP/reg.html"; check_page "registration page" "$TMP/reg.html"; else bad "no registration link"; fi
RST=$(grep -o 'href="[^"]*reset-credentials[^"]*"' "$TMP/login.html" | head -1 | sed 's/^href="//; s/"$//; s/&amp;/\&/g')
if [ -n "$RST" ]; then curl -s -L -b "$JAR" -c "$JAR" "$BASEURL$RST" -o "$TMP/rst.html"; check_page "reset page" "$TMP/rst.html"; else bad "no reset link"; fi
# error page
curl -s "$BASEURL/realms/$REALM/protocol/openid-connect/auth?client_id=nope&response_type=code&redirect_uri=$BASEURL/x" -o "$TMP/err.html"
grep -q "/login/$THEME/css/theme.css" "$TMP/err.html" && ok "error page uses the theme" || bad "error page does not use the theme"

if [ -n "${KEEP_SHOTS:-}" ]; then
  mkdir -p "$KEEP_SHOTS"; cp "$TMP/login.html" "$KEEP_SHOTS/login-$VERSION-$BASE.html"
fi
[ "$fail" = 0 ] && echo "PASS Keycloak $VERSION $BASE $PACK" || { echo "FAILED Keycloak $VERSION $BASE $PACK"; docker logs "$NAME" 2>&1 | tail -15; }
exit "$fail"
