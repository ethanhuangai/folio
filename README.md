# Folio

<p align="center">
  <img src="docs/readme-banner.png" alt="Folio — Folded F mark and wordmark, with the line: A quiet, local-first note and to-do workspace." width="760" />
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-7c3aed" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-181818?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
</p>

Folio is a quiet, local-first note and to-do workspace with an AI helper. It is built for focused writing: open a note, think, and keep your tasks beside it. Everything stays in a local `data/` folder on your computer.

## What it does

- **Notes** — Markdown notes with a calm reading view and a plain editing view. Headings, lists, quotes, code blocks and inline code all render cleanly.
- **To-do lists** — dedicated todo notes plus task lists inside any note. Check tasks off, add tasks with Enter and see progress at a glance.
- **Tags, pinning and sorting** — tag notes, filter by tag, pin important notes and sort by updated, created or title.
- **Wikilinks and backlinks** — link notes with `[[double brackets]]`. Backlinks appear at the bottom of the note.
- **Attachments** — paste or drag and drop an image or file into a note. Images sit inline in reading mode, and other files show as a quiet file chip with download and remove. Files are stored in `data/attachments/` next to the workspace file.
- **Note templates** — Interview Notes, Article Outline, Pitch and Daily Plan. Start one from the command palette or quick capture, and add or edit templates in Settings. There is no template gallery on screen.
- **Trash and Archive** — Delete moves a note to Trash for 30 days, where you can restore it or delete it forever. Archive hides a note from search, the explorer, the graph and AI Buddy without deleting it. Reach both from the command palette, the explorer footer or the note menu.
- **Print and PDF** — print a note or save it as PDF from the note menu or the command palette. One clean paper layout with the Folded F mark and the purple accent.
- **Backups and restore** — Folio saves a local backup when you first open it each day, and you can run **Back up now** from Settings or the command palette. Backups live in `data/backups/` on your computer and hold notes, tasks, templates, attachments and your look settings. The last 10 are kept. Restore one in **Settings → Backups** or with **Restore a backup…** in the command palette: it asks first, saves a safety backup of your current data, then brings everything back. There is no cloud copy.
- **Note lock** — lock a note with a local passcode from its right-click menu or the command palette. A locked note shows a clean lock screen and its body stays hidden in the explorer, search, graph, print and AI Buddy until you unlock it for the session. Locked notes are never sent to Gemini. Lock it again with **Lock now**, or remove the lock with the passcode or a local reset if you forget it. The lock hides the note inside Folio only; it does not encrypt the note on disk, and locked text stays readable in `workspace.json` and in backups.
- **Search and command palette** — search notes and jump to them, or run commands such as new note, new from template, quick capture, focus mode, typewriter scrolling, lock or unlock a note, back up now, restore a backup, archive, Trash, print, panel toggles and graph view.
- **Commands and controls list** — open **Settings → Commands and controls** to see every shortcut and command in one quiet, read-only list, grouped by area.
- **Quick capture** — send a thought to the Inbox without leaving what you are doing. You can also start a note from a template here.
- **Focus mode and typewriter scrolling** — hide the rest of the workspace, and keep the line you type near the middle of the screen.
- **AI Buddy** — Summarize Current Note, View My Day, or ask a question about your vault. Powered by Google Gemini. The rest of the app works without a key.
- **Graph view** — see notes and wikilinks as a small force-directed graph. Click a node to open it.
- **Export** — copy a note as Markdown or export it as a `.md` file from the note menu. Attachment links stay in the Markdown as `attachments/<file>` paths.
- **Four looks** — Default Dark, Default Light, Glass Dark and Glass Light, with a dark opening animation and gentle motion. Reduced-motion settings are respected.
- **Loading credit** — the opening screen shows the Folded F animation and, near the bottom, a quiet "A Forma tool" line with the Forma logo in its blue-gem dark variant.

## Four looks

Folio has two independent choices in **Settings → Appearance**: **Style** (Default or Glass) and **Mode** (Dark or Light).

| | Dark | Light |
| --- | --- | --- |
| **Default** | ![Folio in Default Dark](docs/screenshots/default-dark.png) | ![Folio in Default Light](docs/screenshots/default-light.png) |
| **Glass** | ![Folio in Glass Dark](docs/screenshots/glass-dark.png) | ![Folio in Glass Light](docs/screenshots/glass-light.png) |

- **Default** is the matte Folio look: flat surfaces, square corners and quiet borders.
- **Glass** floats each pane as frosted glass with squircle corners, a pill ribbon and tab bar, circular buttons, soft highlights and shadows. In Dark it is black glass; in Light it is bright white glass over pale gray.
- Switch in **Settings → Appearance** (gear in the ribbon, or `Ctrl+,`). The choice is saved on this computer and restored before the first paint.
- The opening screen is always the dark Folded F animation, whatever look is chosen. It ends with the small Forma credit at the bottom.

## Shortcuts

Use `Cmd` instead of `Ctrl` on macOS. Open **Settings → Commands and controls** to see every shortcut and command in the app, including actions without a shortcut. Note lock and backup actions have no default key: run them from the command palette, the note right-click menu or Settings.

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
| Storage | Local files: `data/workspace.json`, `data/attachments/`, `data/templates.json` and `data/backups/` |

## Getting started

Requirements: Node.js 20.9 or newer. A Gemini API key is optional and only needed for AI Buddy.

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

Get a key at https://aistudio.google.com/apikey and paste it into `.env.local` as `GEMINI_API_KEY=...`, then restart the app.

### Your data

Everything stays in the `data/` folder next to the app:

- `workspace.json` holds notes, tasks, tags, archive and Trash state, attachment records and note lock hashes.
- `attachments/` holds pasted or dropped files. It is created on the first attachment.
- `templates.json` holds templates after you add or edit one in Settings. It is created on the first change; the four built-in templates live in code.
- `backups/` holds local backups, one folder per backup, with the last 10 kept. A daily backup runs on first open. Each backup holds `workspace.json`, `templates.json`, `attachments/` and a `manifest.json` with the date, size and saved look settings.

Note lock is a privacy lock inside the app. It hides a locked note in Folio and keeps it out of AI Buddy, but it does not encrypt files on disk: locked note text stays readable in `workspace.json` and in backups.

Copy the `data/` folder to back up or move the whole vault, notes, attachments, templates and backups together. `data/attachments/`, `data/templates.json` and `data/backups/` are ignored by Git; `data/workspace.json` is the tracked demo vault.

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
  api/attachments/    Save, serve and remove note attachments
  api/backups/        Create, list and restore local backups
  api/templates/      Read and write data/templates.json
  api/workspace/      Read and write data/workspace.json
components/           AppShell, Ribbon, Explorer, Editor, BackupsPanel, LockDialog, PrintSheet, VaultDialog, Settings, ...
data/workspace.json   Saved notes and tasks
data/attachments/     Local attachments (created on first attach, ignored by Git)
data/templates.json   Edited templates (created on first change, ignored by Git)
data/backups/         Local backups (created on first open, ignored by Git)
docs/screenshots/     Workspace screenshots for the four looks
lib/                  Store, backup, lock, Markdown, wikilinks, tags, attachments, templates, vault, export and types
public/brand/folio/   Logo lockups, app tile exports and the Folio mark
public/brand/forma/   Forma logo used on the loading screen
```

`components/AppShell.tsx` owns the workspace state, tabs and shortcuts. `lib/store.ts` owns reads and writes to the JSON store. `app/globals.css` holds the tokens and rules for all four looks.

## Brand

The brand mark is the Folded F: a white F with a small violet square, set on a dark tile. The lockups, app tile exports and SVG mark live in `public/brand/folio/`. The Forma logo (dark variant with the blue gem) lives in `public/brand/forma/` and appears with "A Forma tool" at the bottom of the loading screen.

## Status

Folio is an open-source project under the MIT License. It runs on your computer as a local-first app. There is no hosted version.

## License

MIT. See [LICENSE](LICENSE).
