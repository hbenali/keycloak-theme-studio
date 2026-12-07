# Releasing keycloak-theme-studio

Releases are driven by a **signed git tag**: pushing the tag makes GitHub Actions build and publish the artifacts
(the offline copy of the studio and its checksums) and create a **draft** GitHub release with those assets attached. Releases are
**immutable** once published (assets and the tag can't change afterwards), so the workflow never publishes by
itself: you wait for the draft, write the notes and publish it.

1. Make sure the default branch is up to date and green, and there are no open security alerts.

    ```sh
    git checkout main && git pull --rebase origin main
    npm test
    gh api repos/hbenali/keycloak-theme-studio/dependabot/alerts -q '[.[]|select(.state=="open")]|length'
    gh api 'repos/hbenali/keycloak-theme-studio/code-scanning/alerts?state=open' -q length
    ```

1. Bump `version` in `package.json` (the release workflow refuses a tag that differs), commit and push.

    ```sh
    git commit -am "chore: bump version to X.Y.Z" && git push origin main
    ```

1. Create a **signed** tag (`-s`; a plain `git tag` makes an unsigned one) and push it. This triggers the publish workflow.
   Never force-retag a published version: pushing a tag re-triggers publishing.

    ```sh
    git tag -s X.Y.Z -m "X.Y.Z" && git tag -v X.Y.Z && git push origin X.Y.Z
    ```

1. Wait for the workflow to finish: it creates a **draft** release with the artifacts attached. Then write the notes
   (security fixes first) and publish. The `gh` token needs the `workflow` scope.

    ```sh
    gh release edit X.Y.Z --title X.Y.Z --notes-file notes.md --draft=false
    ```

1. Verify the zip and `SHA256SUMS` are on the release, the Pages deploy for the same commit is green, the live site
   answers, and CI, compatibility, CodeQL, Trivy and Scorecard are green with no open alerts.
