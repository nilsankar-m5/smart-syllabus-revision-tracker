# Release checklist

[GitHub repository](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker) · [Production site](https://smart-study-nine-delta.vercel.app/)

The production URL was verified in M11B. M12 has been verified locally and is pending publication.

## Prepared locally

- [x] Reviewed the tracked repository and local history for private study files, build output and recognized credential patterns in M10.
- [x] Verified 16 unit tests and 13 browser scenarios on each of Chromium, Firefox and WebKit across the full runs and focused reruns in M10.
- [x] Documented setup, usage, architecture, algorithms and testing evidence.
- [x] Prepared GitHub Actions quality checks and Vercel project configuration.

The quality workflow installs the lockfile, runs ESLint, generates Next.js route types, checks TypeScript, runs Vitest and builds once. It runs the browser suite against that production build in Chromium, Firefox and WebKit. The hosted run passed for M11B commit `52630e2`. Hosted M12 verification is pending. [M11B GitHub Actions run](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker/actions/runs/51063958601)

The Vercel configuration uses the Next.js preset, Node.js 24.x from the package manifest, `npm ci` and `npm run build`. Use the repository root and framework-managed output. The build needs access to package dependencies and the Inter font source. No application environment secrets are required. [Vercel project configuration](https://vercel.com/docs/project-configuration) · [Supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

## M12 publication checks

- [x] Verify Try Sample with predefined content, the separate PDF download, reset and fresh insertion, and the final Home and About behavior locally. [M12 evidence](codex-evidence-pack.md#m12--on-demand-sample-experience)
- [ ] Obtain Engineer approval to push and verify GitHub authentication for `nilsankar-m5`. Push the approved commits and record the hosted M12 run.
- [ ] Verify the Vercel preview deployment source commit and Node major, then smoke-test the sample, manual PDF review, reset, and About portfolio link with synthetic data.
- [ ] Obtain Engineer approval for production. Verify the deployed M12 commit and record live results before submitting competition evidence.

## Known limitations

- Scans and image-only PDFs require selectable text. Complex layouts, tables, graphical formulas and irregular headings may extract imperfectly. Manual review is required. Password-protected files are rejected, and an encrypted fixture was not included in the final browser audit.
- Browser storage is local to a site and browser profile. It may be lost if the browser clears site data. The size shown is an estimate of serialized records.
- Answer checks compare wording. Reading exploration is based on opening study text, and scroll recovery is approximate after reflow.
- Browser verification used Playwright engines on Windows. Native Safari devices and manual screen-reader testing remain unverified. Downloaded calendar contents were checked against relevant iCalendar properties, and import into external calendar clients remains unverified.
