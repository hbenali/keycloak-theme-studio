# Contributing

```sh
git clone https://github.com/hbenali/keycloak-theme-studio && cd keycloak-theme-studio
npm test
npm run serve   # http://localhost:8080
```

**Architecture in one minute.** `site/js/theme.js` is a pure module: a design model goes in, files come out (CSS, properties, messages, a script, images, zip/JAR layouts). `site/js/app.js` is the interface around it. Previews are real Keycloak pages captured by `scripts/capture.sh` into `site/snapshots/`. `scripts/verify-kc.sh` installs a generated theme on a real Keycloak and checks what it serves.

**Adding a feature.** Put the logic in `theme.js` with a test, wire the control in `app.js` and `index.html`, add French text to `i18n.js`, and run `verify-kc.sh` on one Keycloak version.

**Conventions.** Conventional Commits, no new dependencies, strict CSP (no inline script or style). Details in [`CLAUDE.md`](https://github.com/hbenali/keycloak-theme-studio/blob/HEAD/CLAUDE.md).

**Releases.** See [`RELEASING.md`](https://github.com/hbenali/keycloak-theme-studio/blob/HEAD/RELEASING.md). Report vulnerabilities privately: see [Security](Security).
