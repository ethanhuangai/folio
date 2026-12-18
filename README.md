# Folio

<p align="center">
  <img src="public/brand/folio/folio-logo-dark.png" alt="Folio — Folded F logo and wordmark" width="560" />
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-7c3aed" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-181818?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
</p>

Folio is a quiet, local-first note and to-do workspace with an AI helper. It is built for focused writing: open a note, think, and keep your tasks beside it. Everything is saved to one JSON file on your computer.

## What it does

- **Notes** — Markdown notes with a calm reading view and a plain editing view. Headings, lists, quotes, code blocks and inline code all render cleanly.
- **To-do lists** — dedicated todo notes plus task lists inside any note. Check tasks off, add tasks with Enter and see progress at a glance.
- **Tags, pinning and sorting** — tag notes, filter by tag, pin important notes and sort by updated, created or title.
- **Wikilinks and backlinks** — link notes with `[[double brackets]]`. Backlinks appear at the bottom of the note.
- **Search and command palette** — search notes and jump to them, or run commands such as new note, quick capture, focus mode, typewriter scrolling, panel toggles and graph view.
- **Quick capture** — send a thought to the Inbox without leaving what you are doing.
- **Focus mode and typewriter scrolling** — hide the rest of the workspace, and keep the line you type near the middle of the screen.
- **AI Buddy** — Summarize Current Note, View My Day, or ask a question about your vault. Powered by Google Gemini. The rest of the app works without a key.
- **Graph view** — see notes and wikilinks as a small force-directed graph. Click a node to open it.
- **Export** — copy a note as Markdown or export it as a `.md` file from the note menu.
- **Four looks** — Default Dark, Default Light, Glass Dark and Glass Light, with a dark opening animation and gentle motion. Reduced-motion settings are respected.

## Four looks

Folio has two independent choices in **Settings → Appearance**: **Style** (Default or Glass) and **Mode** (Dark or Light).

| | Dark | Light |
| --- | --- | --- |
| **Default** | ![Folio in Default Dark](docs/screenshots/default-dark.png) | ![Folio in Default Light](docs/screenshots/default-light.png) |
| **Glass** | ![Folio in Glass Dark](docs/screenshots/glass-dark.png) | ![Folio in Glass Light](docs/screenshots/glass-light.png) |

- **Default** is the matte Folio look: flat surfaces, square corners and quiet borders.
- **Glass** floats each pane as frosted glass with squircle corners, a pill ribbon and tab bar, circular buttons, soft highlights and shadows. In Dark it is black glass; in Light it is bright white glass over pale gray.
- Switch in **Settings → Appearance** (gear in the ribbon, or `Ctrl+,`). The choice is saved on this computer and restored before the first paint.

## Shortcuts

Use `Cmd` instead of `Ctrl` on macOS.

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` / `Ctrl+P` | Search notes |
| `Ctrl+Shift+P` | Command palette |
| `Ctrl+,` | Open Settings |
| `Ctrl+S` | Save now |
| `Ctrl+E` | Switch Reading / Editing |
| `Ctrl+\` | Show or hide the file explorer |
| `Ctrl+Shift+F` | Toggle focus mode |
| `Alt+N` | New note |
| `Alt+C` | Quick capture to Inbox |
| `F2` | Rename the open note |
| `Esc` | Close a dialog or leave focus mode |
| `Enter` | Add a task from the task field |

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS with CSS variables for the four looks |
| Graph | `react-force-graph-2d` on a 2D canvas |
| AI | Google Gemini through `@google/genai` |
| Storage | Local JSON file at `data/workspace.json` |

## Getting started

Requirements: Node.js 20 or newer. A Gemini API key is optional and only needed for AI Buddy.

```bash
npm install
cp .env.example .env.local   # add your Gemini key (optional)
npm run dev
```

Open http://localhost:3000.

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | No | Auth for AI Buddy (`app/api/ai`). Without it, notes, tasks, search, graph and the four looks still work. |

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Type-check with `tsc --noEmit` |

## Project structure

```
app/                  App Router page, global styles and API routes
  api/ai/             AI Buddy route (Gemini)
  api/workspace/      Read and write data/workspace.json
components/           AppShell, Ribbon, Explorer, Editor, AIBuddy, GraphView, Settings, ...
data/workspace.json   Saved notes and tasks
docs/screenshots/     Workspace screenshots for the four looks
lib/                  Store, Markdown, wikilinks, tags, export and types
public/brand/folio/   Logo lockups, app tile exports and the Folio mark
```

`components/AppShell.tsx` owns the workspace state, tabs and shortcuts. `lib/store.ts` owns reads and writes to the JSON store. `app/globals.css` holds the tokens and rules for all four looks.

## Brand

The brand mark is the Folded F: a white F with a small violet square, set on a dark tile. The lockups, app tile exports and SVG mark live in `public/brand/folio/`.

## Status

This is a private repository. It is shared for personal use and is not published as a public download.

## License

MIT. See [LICENSE](LICENSE).
