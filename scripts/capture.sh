#!/usr/bin/env bash
# Captures the real HTML of Keycloak's login pages, for the preview in site/.
#
#   scripts/capture.sh [KC_VERSION]        (default: the version in site/data/versions.json "snapshots")
#
# Starts a throw-away Keycloak container (start-dev, H2), builds a demo realm
# (registration, reset password, remember me, social providers, users stuck on
# each required action), then for each built-in login theme (keycloak = PatternFly 4,
# keycloak.v2 = PatternFly 5) walks the flows with curl and stores:
#   site/snapshots/<theme>/<page>.html     markup, scripts removed, resource URLs made relative
#   site/snapshots/<theme>/res/...         the stylesheets/images/fonts those pages use
# Nothing here is secret: the container and the demo users exist only for the run.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="${1:-$(jq -r .snapshots "$ROOT/site/data/versions.json")}"
PORT="${KC_PORT:-18081}"
NAME="kc-capture-$$"
BASE="http://localhost:$PORT"
REALM=demo
TMP="$(mktemp -d)"
OUT="$ROOT/site/snapshots"

cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT

echo "== starting Keycloak $VERSION"
docker run -d --name "$NAME" -p "$PORT:8080" \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  "quay.io/keycloak/keycloak:$VERSION" start-dev >/dev/null
for _ in $(seq 1 90); do curl -sf "$BASE/realms/master" >/dev/null && break; sleep 2; done
curl -sf "$BASE/realms/master" >/dev/null || { echo "Keycloak did not start" >&2; exit 1; }

TOKEN=$(curl -s -d client_id=admin-cli -d username=admin -d password=admin -d grant_type=password \
  "$BASE/realms/master/protocol/openid-connect/token" | jq -r .access_token)
api() { local m=$1 p=$2; shift 2; curl -s -X "$m" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' "$BASE/admin/realms$p" "$@"; }

echo "== building the demo realm"
api POST "" -d '{"realm":"demo","enabled":true,"displayName":"Acme","registrationAllowed":true,"resetPasswordAllowed":true,"rememberMe":true,"loginWithEmailAllowed":true,"internationalizationEnabled":true,"supportedLocales":["en","fr","de","es","ar"],"defaultLocale":"en","sslRequired":"none"}' >/dev/null
for idp in github google; do
  api POST "/$REALM/identity-provider/instances" -d "{\"alias\":\"$idp\",\"providerId\":\"$idp\",\"enabled\":true,\"config\":{\"clientId\":\"demo\",\"clientSecret\":\"demo\"}}" >/dev/null
done
api PUT "/$REALM/authentication/required-actions/TERMS_AND_CONDITIONS" -d '{"alias":"TERMS_AND_CONDITIONS","name":"Terms and Conditions","providerId":"TERMS_AND_CONDITIONS","enabled":true,"defaultAction":false,"priority":20,"config":{}}' >/dev/null
mkuser() { # name requiredAction
  local acts='[]'; [ -n "${2:-}" ] && acts="[\"$2\"]"
  api POST "/$REALM/users" -d "{\"username\":\"$1\",\"email\":\"$1@example.org\",\"firstName\":\"$1\",\"lastName\":\"Demo\",\"enabled\":true,\"emailVerified\":true,\"requiredActions\":$acts,\"credentials\":[{\"type\":\"password\",\"value\":\"demo-pass\",\"temporary\":false}]}" >/dev/null
}
mkuser alice
mkuser pwd UPDATE_PASSWORD
mkuser totp CONFIGURE_TOTP
mkuser profile UPDATE_PROFILE
mkuser terms TERMS_AND_CONDITIONS

api POST "/$REALM/clients" -d '{"clientId":"preview","publicClient":true,"standardFlowEnabled":true,"redirectUris":["*"],"webOrigins":["*"],"attributes":{"post.logout.redirect.uris":"*"}}' >/dev/null
AUTH="$BASE/realms/$REALM/protocol/openid-connect/auth?client_id=preview&response_type=code&scope=openid&redirect_uri=$BASE/cb"

unesc() { sed 's/&amp;/\&/g; s/&quot;/"/g; s/&#39;/'"'"'/g'; }
form_action() { { grep -o 'action="[^"]*"' "$1" | head -1 | sed 's/^action="//; s/"$//' | unesc; } || true; }
link_href() { grep -o "href=\"[^\"]*$2[^\"]*\"" "$1" | head -1 | sed 's/^href="//; s/"$//' | unesc || true; }
abs() { case "$1" in http*) echo "$1" ;; /*) echo "$BASE$1" ;; *) echo "$BASE/$1" ;; esac; }
get()  { curl -sL -b "$JAR" -c "$JAR" "$(abs "$1")" -o "$2"; }
post() { local url=$1 out=$2; shift 2; curl -s -b "$JAR" -c "$JAR" -L "$(abs "$url")" -o "$out" "$@"; }

login_as() { # user -> leaves the next page in $TMP/after.html
  : >"$JAR"; get "$AUTH" "$TMP/l.html"
  post "$(form_action "$TMP/l.html")" "$TMP/after.html" --data-urlencode "username=$1" --data-urlencode "password=demo-pass" --data-urlencode credentialId=
}

LOCALES="en fr de es ar"

capture_locale() { # theme locale
  local theme=$1 loc=$2 dir="$OUT/$1/$2" root="$OUT/$1"
  local auth="$AUTH&ui_locales=$loc"
  mkdir -p "$dir"
  JAR="$TMP/jar-$theme-$loc"

  : >"$JAR"; get "$auth" "$dir/login.raw"
  # wrong password -> error state
  post "$(form_action "$dir/login.raw")" "$dir/login-error.raw" --data-urlencode username=alice --data-urlencode password=wrong --data-urlencode credentialId=
  # registration and reset credentials, linked from the login page
  local reg rst
  reg=$(link_href "$dir/login.raw" "registration"); [ -n "$reg" ] && get "$reg" "$dir/register.raw"
  rst=$(link_href "$dir/login.raw" "reset-credentials"); [ -n "$rst" ] && get "$rst" "$dir/forgot-password.raw"
  # required actions (each user is stuck on one)
  login_as_loc() { : >"$JAR"; get "$auth" "$TMP/l.html"; post "$(form_action "$TMP/l.html")" "$TMP/after.html" --data-urlencode "username=$1" --data-urlencode "password=demo-pass" --data-urlencode credentialId=; }
  login_as_loc pwd;     cp "$TMP/after.html" "$dir/update-password.raw"
  login_as_loc totp;    cp "$TMP/after.html" "$dir/configure-otp.raw"
  login_as_loc profile; cp "$TMP/after.html" "$dir/update-profile.raw"
  login_as_loc terms;   cp "$TMP/after.html" "$dir/terms.raw"
  # error page (unknown client) and logout confirmation
  : >"$JAR"; get "$BASE/realms/$REALM/protocol/openid-connect/auth?client_id=nope&response_type=code&redirect_uri=$BASE/x&ui_locales=$loc" "$dir/error.raw"
  login_as_loc alice
  get "$BASE/realms/$REALM/protocol/openid-connect/logout?ui_locales=$loc" "$dir/logout-confirm.raw"

  node "$ROOT/scripts/snapshot-post.js" "$dir" "$BASE" "$root"
}

capture_theme() {
  local theme=$1
  echo "== theme $theme"
  local cur; cur=$(api GET "/$REALM")
  echo "$cur" | jq --arg t "$theme" '.loginTheme=$t' | api PUT "/$REALM" -d @- >/dev/null
  rm -rf "$OUT/$theme"; mkdir -p "$OUT/$theme"
  for loc in $LOCALES; do echo "-- $loc"; capture_locale "$theme" "$loc"; done
}

capture_theme keycloak
capture_theme keycloak.v2

echo "== Keycloak's own wording for the texts the studio can change"
docker cp "$NAME:/opt/keycloak/lib/lib/main/org.keycloak.keycloak-themes-$VERSION.jar" "$TMP/themes.jar"
node "$ROOT/scripts/extract-messages.js" "$TMP/themes.jar" "$ROOT/site/data/messages.json"

jq --arg v "$VERSION" '.snapshots=$v' "$ROOT/site/data/versions.json" >"$TMP/v.json" && cp "$TMP/v.json" "$ROOT/site/data/versions.json"
echo "== done: $(find "$OUT" -name '*.html' | wc -l) pages in $OUT"
