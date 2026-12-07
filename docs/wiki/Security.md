# Security

- The studio runs entirely in your browser. Your logo, colours, texts and images are never uploaded; the design is kept in `localStorage` on your machine only.
- The page ships a strict Content Security Policy (no inline scripts or styles, no third-party hosts).
- Generated themes are plain CSS, properties files, one small script and images. Read the files before you install them, as with any theme: a theme runs on your sign-in page.
- Imported design files and uploaded images are validated and bounded before use.

To report a vulnerability, see [`SECURITY.md`](https://github.com/hbenali/keycloak-theme-studio/blob/HEAD/SECURITY.md): use GitHub's private vulnerability reporting, not a public issue.
