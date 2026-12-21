# Smart Syllabus & Revision Tracker

A local-first study workspace by H Nilsankar Singha for the GeeksforGeeks × OpenAI Build with Codex competition. Organize syllabuses, review PDF imports, read study notes, practise concepts and plan revisions at your own pace.

See [AGENTS.md](AGENTS.md) for the approved requirements and [the Codex Evidence Pack](docs/codex-evidence-pack.md) for implementation and verification.

## Local development

With the project dependencies installed, run `npm run dev` and open [localhost:3000](http://localhost:3000). The foundation was verified with Node.js 24.22.1 and npm 12.2.3.

Run checks from the repository root.

```sh
npm run lint
npm exec -- next typegen
npm exec -- tsc --noEmit
npm exec -- vitest run
npm exec -- playwright test
npm run build
```

Playwright defaults to Chromium. Install the corresponding Playwright browser and set `PLAYWRIGHT_BROWSER` to `firefox` or `webkit` to test another engine. Set `PLAYWRIGHT_BASE_URL` to use an existing local server.
