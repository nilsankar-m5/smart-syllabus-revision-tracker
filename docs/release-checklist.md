# Release checklist

## Prepared locally

- [x] Reviewed the tracked repository and local history for private study files, build output and recognized credential patterns in M10.
- [x] Verified 16 unit tests and 13 browser scenarios on each of Chromium, Firefox and WebKit across the full runs and focused reruns in M10.
- [x] Documented setup, usage, architecture, algorithms and testing evidence.
- [x] Prepared GitHub Actions quality checks and Vercel project configuration.

The local quality workflow installs the lockfile, runs ESLint, generates Next.js route types, checks TypeScript, runs Vitest and builds once. It runs the browser suite against that production build in Chromium, Firefox and WebKit. GitHub-hosted execution remains pending. [Playwright CI setup](https://playwright.dev/docs/ci)

The Vercel configuration uses the Next.js preset, Node.js 24.x from the package manifest, `npm ci` and `npm run build`. Use the repository root and framework-managed output. The build needs access to package dependencies and the Inter font source. No application environment secrets are required. [Vercel project configuration](https://vercel.com/docs/project-configuration) · [Supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

## Pending Engineer approval

- [ ] Verify the active GitHub account is `nilsankar-m5`. Confirm publication rights for the design exports and synthetic fixture, then approve the public repository and target remote.
- [ ] Create the approved repository and push the reviewed commit. Verify the first GitHub Actions run and record its link and actual results.
- [ ] Connect the approved GitHub repository to Vercel and create a preview deployment. Confirm the Node major and build logs.
- [ ] Smoke-test the preview at its HTTPS origin. Check import and local worker loading, reload persistence, reading, practice, revision and calendar export with synthetic data.
- [ ] Obtain Engineer approval for production. Record the production URL and actual verification results before submitting competition evidence.

## Known limitations

- Scans and image-only PDFs require selectable text. Complex layouts, tables, graphical formulas and irregular headings may extract imperfectly. Manual review is required. Password-protected files are rejected, and an encrypted fixture was not included in the final browser audit.
- Browser storage is local to a site and browser profile. It may be lost if the browser clears site data. The size shown is an estimate of serialized records.
- Answer checks compare wording. Reading exploration is based on opening study text, and scroll recovery is approximate after reflow.
- Browser verification used Playwright engines on Windows. Native Safari devices and manual screen-reader testing remain unverified. Downloaded calendar contents were checked against relevant iCalendar properties, and import into external calendar clients remains unverified.
