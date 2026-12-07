# Security policy

## Supported versions

Only the latest release receives security fixes. Please upgrade before reporting an issue you found in an older version.

| Version | Supported |
| --- | --- |
| Latest release ([GitHub releases](https://github.com/hbenali/keycloak-theme-studio/releases/latest)) | yes |
| Anything older | no |

## Reporting a vulnerability

**Please don't open a public issue or pull request for a security problem.** Report it privately through GitHub: **[Report a vulnerability](https://github.com/hbenali/keycloak-theme-studio/security/advisories/new)** (private vulnerability reporting).

Include what you can of:

- the studio version or URL, your browser, and the Keycloak version if a generated theme is involved;
- what an attacker can do and what they need (a crafted design file, an uploaded image, a visit to a page, ...);
- steps or a proof of concept to reproduce it.

## What to expect

- an acknowledgement within **3 working days**;
- an assessment and, if it is a vulnerability, a fix plan within **10 working days**;
- a fix released as soon as it is ready and verified, with the release notes describing the problem and how to mitigate it, crediting you if you wish;
- coordinated disclosure: please keep details private until a fixed release is available.

This is a volunteer-maintained project; there is no bug bounty.

## Scope

In scope: the studio site, the themes it generates and its release artifacts. Typical findings: script injection through an imported design file, an uploaded image or a text override (into the studio, the preview or the generated theme); CSS or properties-file injection that escapes the generated value; path traversal or malformed entries in the generated zip/JAR; a CSP bypass; unbounded input (size, count, depth) that freezes the page.

Out of scope: issues that require an already-compromised host; missing hardening with no concrete impact; vulnerabilities in third-party dependencies with no demonstrated impact on keycloak-theme-studio (report those upstream; Dependabot and Trivy track them here).

## How security is checked here

CodeQL (code scanning, including the GitHub Actions workflows), Trivy (dependencies and secrets), OpenSSF Scorecard and Dependabot run on every push and on a schedule; results are in the repository's Security tab. Release tags are signed and releases are immutable.

## Past security fixes

Fixed vulnerabilities are described in the [release notes](https://github.com/hbenali/keycloak-theme-studio/releases).
