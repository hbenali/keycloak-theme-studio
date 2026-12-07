# keycloak-theme-studio

Static site (GitHub Pages) that designs, previews and exports a Keycloak login theme. No build step, no runtime dependencies.

## Commands

- `npm test`: unit tests (Node 22 built-in runner), including site hygiene checks.
- `npm run serve`: serve `site/` on http://localhost:8080.
- `for f in site/js/*.js scripts/*.js; do node --check "$f"; done`: syntax check.
- `scripts/verify-kc.sh VERSION [classic|v2] [dir|jar]`: install a generated theme on a real Keycloak in Docker and assert what it serves. Run it after any change to `site/js/theme.js`.
- `scripts/capture.sh`: refresh `site/snapshots/` from a real Keycloak (Docker, slow).
- `node scripts/build-theme.js --help`: build a theme without the browser.
- `scripts/render.js`: headless Chrome screenshot of a preview.

## Layout

- `site/js/theme.js`: pure core. Model, `sanitize`, CSS/properties/messages/JS generation, folder and JAR layouts. All tests target it.
- `site/js/app.js`: the UI (controls, preview frames, layout editor, downloads). `i18n.js`: en/fr dictionary. `zip.js`: STORE zip writer. `image.js`: upload and downscale.
- `site/snapshots/<theme>/<locale>/<page>.html` + `res/`: captured Keycloak pages. Generated, do not edit by hand.
- `site/data/versions.json`: versions the compatibility workflow tests. `messages.json`: Keycloak's default wording, generated.
- `site/docs/*.{en,fr}.html`: install guide and versions page, one file per language.

## Conventions and gotchas

- **Strict CSP** (meta tag in `index.html`): `script-src 'self'`, `style-src 'self'`. No inline scripts, no inline `style=""` attributes (set styles through CSSOM), no `innerHTML` with data. A test guards this.
- **Relative URLs only**: the site is served from `/keycloak-theme-studio/` on github.io and from `/` on the custom domain.
- **Snapshots cannot run scripts** (iframes use `sandbox="allow-same-origin"`), so the light/dark switch button and the selection overlay are drawn by the parent page.
- **The generated theme is CSS-only on purpose**: no FTL overrides, so it survives Keycloak upgrades. `keycloak.v2` is tested from Keycloak 24.0.5; `keycloak` (classic) is tested from 22.0.5.
- The theme's scripts (`scripts=js/theme-switch.js js/theme-banner.js`, space separated) are rendered by the base `template.ftl` through `properties.scripts` (checked in the 26.8.2 template; pages' own `scripts` are added after, not instead). The switch and the collapsible banner are progressive extras: the theme works without them.
- Untrusted input (imported design JSON, uploaded files, text overrides) goes through `sanitize()`; use `Object.hasOwn`, never plain property reads (`__proto__` bug found by a test).
- Messages are MessageFormat: a single quote must be doubled (`''`).
- `ui_locales=fr` selects the locale on a Keycloak login page; `kc_locale` does not.
- Keycloak < 26.0 uses `KEYCLOAK_ADMIN*`, 26+ uses `KC_BOOTSTRAP_ADMIN_*`.
- The `account-console` client requires PKCE, so scripts use a custom public client.
- Keep dependencies at zero; prefer a small in-repo helper.

## Security checks and GitHub config

- Explicit CodeQL (`codeql.yml`, languages javascript-typescript and actions); GitHub's default setup must stay off.
- Trivy (`trivy.yml`, `.trivyignore.yaml`): exceptions need a written reason. OpenSSF Scorecard (`scorecard.yml`).
- Every third-party Action is pinned to a commit SHA with the version in a comment; Dependabot (github-actions only) keeps them current. Workflow tokens are read-only unless a job needs more, with a comment saying why.
- Check open alerts after pushes and around releases:

  ```sh
  gh api repos/hbenali/keycloak-theme-studio/dependabot/alerts -q '[.[]|select(.state=="open")]|length'
  gh api 'repos/hbenali/keycloak-theme-studio/code-scanning/alerts?state=open' -q length
  ```

## Releasing

See `RELEASING.md`: signed tag `X.Y.Z` (equal to `package.json` version) starts `release.yml`, which makes a draft release with the offline site zip and checksums. Publish it by hand with notes.
