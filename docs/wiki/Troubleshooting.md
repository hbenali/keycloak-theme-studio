# Troubleshooting

**The theme is not in the list.** The folder must end up as `themes/<name>/login/theme.properties`: unzip into the `themes/` directory itself, not into a subfolder of it. With the JAR, run `kc.sh build` after copying it to `providers/`.

**Nothing changed after installing.** Keycloak caches themes. `start-dev` disables caching; otherwise restart, and hard-reload the browser.

**The page looks unstyled.** The base does not match your Keycloak: `keycloak.v2` needs 24.0.5 or later. Rebuild with the classic base, or pick a version in the studio's version selector.

**The dark/light switch (or the banner's collapse button) is missing.** Both come from small scripts listed in the theme's `scripts` property. Check that `js/theme-switch.js` is in the theme's `resources` folder, that the browser blocks nothing in its console, and that *Give visitors a light/dark switch* is on and the colour scheme is *Follow the visitor's system*. Without the script the theme still follows the system setting.

**My reworded text is not shown.** Texts are per language. Reword it in the language the visitor uses, and check the realm has that language enabled (*Realm settings → Localization*).

**The logo or background is not shown in the preview.** Use PNG, JPEG or WebP (SVG is not accepted: served from your Keycloak address, an SVG could run script). Large images are resized; if it still says the image is too large, use a smaller file.

**The preview differs slightly from my server.** Previews are captured from Keycloak 26.8.2. Older versions can differ in spacing; each base only targets the markup of its own parent theme (`keycloak.v2` the PatternFly 5 classes, `keycloak` the classic ones).
