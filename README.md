# Smart Syllabus & Revision Tracker

A local-first study workspace by H Nilsankar Singha for the GeeksforGeeks × OpenAI Build with Codex competition. The planned application helps students organize syllabuses, read their materials, practise concepts and plan revisions without compulsory targets.

The repository is at M1. The Next.js App Router starter is the current application. See [AGENTS.md](AGENTS.md) for approved requirements and [the Codex Evidence Pack](docs/codex-evidence-pack.md) for the foundation inventory and verification.

## Local development

With the project dependencies installed, run `npm run dev` and open [localhost:3000](http://localhost:3000). The foundation was verified with Node.js 24.22.1 and npm 12.2.3.

Run the focused foundation checks from the repository root.

```sh
npm ls --depth=0
npm run lint
npm exec -- next typegen
npm exec -- tsc --noEmit
node --test learning-engine-poc/test/learning.test.mjs
```
