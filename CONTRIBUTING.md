# Contributing

Thanks for helping make Teams Transcript Exporter more reliable.

1. Create a focused branch and keep the published userscript readable.
2. Do not add analytics, remote executable code, meeting data, access tokens, or captured transcript URLs.
3. Update both READMEs when user-facing behavior changes.
4. Add or update tests, then run `npm run verify`.
5. Describe the Teams surface you tested without disclosing tenant or meeting information.

Microsoft's internal response shapes and DOM can change. Prefer small, defensive selectors and normalized data adapters. Keep the native-data path and DOM fallback independent so one can continue working when the other changes.
