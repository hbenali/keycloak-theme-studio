# Keycloak Theme Studio

Design a Keycloak login theme in your browser, preview it on desktop and mobile, and download it ready to install.

**Live studio: <https://kctheme.hbenali.ovh>** · [![Sponsor](https://img.shields.io/badge/Sponsor-%E2%99%A5-ea4aaa)](https://github.com/sponsors/hbenali)

Everything runs in the browser. Your logo, colours and texts are never uploaded.

## Screenshots

![The studio: settings on the left, desktop and mobile previews on the right](docs/screenshots/studio-desktop.png)

| Night preset, dark | Plum preset, light | Night, mobile |
|---|---|---|
| ![Dark theme, sign-in page](docs/screenshots/theme-night-dark.png) | ![Light theme with a gradient background, sign-in page](docs/screenshots/theme-plum-light.png) | ![Dark theme, register page on a phone](docs/screenshots/theme-night-mobile.png) |

## What it does

- **Real previews.** The pages are captured from a running Keycloak (sign in, error, register, forgot password, new password, one-time code, update profile, terms, sign out, error) in English, French, German, Spanish and Arabic, for both base themes.
- **Desktop and mobile side by side**, with a light, dark or system colour scheme.
- **Brand**: logo, dark-mode logo, browser tab icon, background colour, gradient or image (large images are resized for you; drag and drop works).
- **Colour, shape, layout**: two palettes (light and dark) with contrast ratios, corner radius, card width and shadow, typeface, centred card or split panel.
- **Move and resize** the logo, card, title, form, social buttons, register link and language selector. Desktop and mobile are set separately.
- **Light/dark switch** for your visitors: follows the system, then remembers their choice.
- **Per-language words**: reword the sign-in texts for each language without touching the others.
- **Download** a theme folder (`.zip`) or a provider JAR (`.jar`). Save and reopen your design as JSON.
- The studio itself is available in English and French.
- **Installable and offline**: it is a PWA, so you can add it to your desktop or phone and keep designing without a connection (pages you have viewed stay available).

The generated theme is CSS, one small script, images and message files on top of Keycloak's own theme. It has no template overrides, so it keeps working when Keycloak changes its pages.

## Install the result

See the install guide in the studio (`#install`) or [`site/docs/install.en.html`](site/docs/install.en.html). In short: unzip into `/opt/keycloak/themes/`, or drop the JAR in `/opt/keycloak/providers/`, run `kc.sh build` if you use `start`, then pick the theme under *Realm settings → Themes → Login theme*.

## Keycloak versions

The classic base works on every version tested (22.0.5 to 26.8.2). The PatternFly 5 base (`keycloak.v2`) needs Keycloak 24.0.5 or later. The table in the studio (`#versions`) and [`site/data/versions.json`](site/data/versions.json) list what the [compatibility workflow](.github/workflows/compat.yml) installs and checks on a real server each week.

## Run it locally

```sh
npm run serve        # http://localhost:8080
npm test             # unit tests, no dependencies to install
```

Node 22 is the only requirement. There is no build step: `site/` is served as it is.

Command-line build of a theme without the browser:

```sh
node scripts/build-theme.js --name acme --base v2 --text 'fr:doLogIn=Entrer' --jar acme.jar
```

## Refresh the preview snapshots

`scripts/capture.sh` starts a Keycloak container, captures every page and language, strips scripts and mirrors the resources into `site/snapshots/`. Docker is needed. `scripts/verify-kc.sh VERSION [classic|v2] [dir|jar]` installs a generated theme on that Keycloak version and checks what the server serves.

## Deploy

Pushing to `main` runs the tests and deploys `site/` to GitHub Pages. The custom domain is set in the repository's Pages settings.

## Not affiliated

This is an independent tool. It is not part of, or endorsed by, the Keycloak project. "Keycloak" is a trademark of its owners.

MIT licensed. Made by [hbenali.ovh](https://hbenali.ovh).
