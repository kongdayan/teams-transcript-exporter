# Contributing

Thanks for helping make Teams Transcript Exporter more reliable.

1. Create a focused branch and keep the published userscript readable.
2. Do not add analytics, remote executable code, meeting data, access tokens, or captured transcript URLs.
3. Update both READMEs when user-facing behavior changes.
4. Install development dependencies with `npm ci`. Add or update tests, then run `npm run verify`.
5. Describe the Teams surface you tested without disclosing tenant or meeting information.

Microsoft's internal response shapes and DOM can change. Prefer small, defensive selectors and normalized data adapters. Keep the native-data path and DOM fallback independent so one can continue working when the other changes.

## Commits and pull requests

- Use a focused branch and descriptive Conventional Commit messages, such as `fix: verify virtual transcript completeness` or `feat: enable stable userscript updates`.
- Open a pull request against `main`; include the problem, resulting behavior, compatibility changes, and validation. Keep code, comments, commit messages, and PR descriptions in English; update both READMEs for users.
- Wait for CI on the latest PR commit before merging. Do not push changes directly to `main`.

## Userscript updates

The GitHub installation channel tracks `main`: Tampermonkey checks `teams-transcript-export.meta.js` and downloads `teams-transcript-export.user.js` when a newer version is available. Merging a version bump therefore publishes an update to GitHub-channel installations; creating a PR or pushing a feature branch does not.

1. Increment `@version` in the userscript and `version` in `package.json` together. Refresh the lockfile with `npm install --package-lock-only`.
2. Update `CHANGELOG.md` and both READMEs when needed.
3. Run `npm run sync:metadata`, then `npm run verify`. CI rejects metadata that differs from the userscript header.
4. Keep the script name, namespace, and stable update/download URLs unchanged so installed scripts retain their identity and update channel.
5. After the reviewed PR is merged and CI passes, check that both public raw URLs serve the new version. Greasy Fork is configured to periodically sync the userscript from the same `main` URL. Check its public version and install URL after the next sync, or use **Admin → Update and sync now** for an immediate check. Do not assume a GitHub push immediately updates the listing; no push webhook is configured.
6. Greasy Fork maintains its own update/download URLs for installed scripts. Keep all six listing descriptions in `docs/greasyfork/<locale>.md` current; `docs/greasyfork-listing.md` documents their separate Additional Info sync configuration. Verify listing updates separately from userscript source updates.
7. After the reviewed release changes are merged and CI passes, push a matching version tag (for example, `v2.4.0`) to trigger `.github/workflows/release.yml`. The workflow checks package/userscript/metadata versions and the changelog, runs `npm run verify`, and creates a GitHub Release with that version's notes, both script files, and `SHA256SUMS.txt`. Creating the tag is a separate publishing action; do it only when the release is approved.
