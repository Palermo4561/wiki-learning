# Wikipedia Learning

A free, privacy-conscious learning extension for Wikipedia with a local evaluation harness. The project is in its feasibility milestone; the scaffold does not yet implement learning behavior.

## Workspaces

- `apps/extension`: WXT, React, TypeScript, and a Chrome Manifest V3 extension scaffold.
- `evals`: local Vite and React harness scaffold for controlled evaluation work.

## Requirements

- Node.js 22 or newer
- npm 11 or newer

## Getting started

Install dependencies from the repository root:

```sh
npm install
```

Run all workspace type checks and production builds:

```sh
npm run typecheck
npm run build
```

Start the extension development server:

```sh
npm run dev:extension
```

WXT does not launch its own temporary Chrome profile. To test with your normal signed-in Chrome profile, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `apps/extension/.output/chrome-mv3`. Reload the extension there after changing files.

Start the local evaluation harness:

```sh
npm run dev --workspace @wiki-learning/evals
```

See [`docs/TECHNICAL_SPEC.md`](docs/TECHNICAL_SPEC.md) for the agreed MVP architecture, behavior, privacy requirements, and milestones.
