# Installation

The studio needs no installation: open <https://kctheme.hbenali.ovh>, design, download. The full step-by-step guide, in English and French, is in the studio's **Install** tab.

## Install the downloaded theme

**Theme folder (.zip)**

1. Unzip it into Keycloak's `themes/` directory, so you get `themes/<name>/login/theme.properties`.
2. Restart Keycloak (or run `kc.sh build` first if you use `start`; `start-dev` picks changes up without caching).
3. Admin Console → *Realm settings* → *Themes* → *Login theme* → choose `<name>` → *Save*.

**Provider JAR (.jar)**

1. Copy it into `providers/`.
2. Run `kc.sh build`, then start Keycloak.
3. Choose the theme as above.

## Which base?

- `keycloak` (classic): every tested version, 22.0.5 and later.
- `keycloak.v2` (PatternFly 5): Keycloak 24.0.5 and later.

The Versions tab lists what is tested on a real server for each release.

## Run your own copy

`npm run serve` in the repository, or unzip the offline `keycloak-theme-studio-site-X.Y.Z.zip` from a release and serve the folder with any static web server.
