# Folio

<p align="center">
  <img src="docs/readme-banner.png" alt="Folio — the Leaves mark and wordmark" width="880" />
</p>

<p align="center">
  <a href="https://github.com/ethanhuangai/folio/releases/tag/v2.3.0"><img src="https://img.shields.io/badge/version-2.3.0-5B7CFA" alt="Folio 2.3.0" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-5B7CFA" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-0F1115?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
</p>

Folio is a quiet, local-first note and to-do workspace with an AI helper. It is built for focused writing: open a note, think, and keep your tasks beside it. Everything stays in a local `data/` folder on your computer.

Version 2.3 adds sticky notes: small paper slips that open over the app with `Alt+S` and save as you type, apart from the note vault.

## Design

Folio 2.3 keeps the same two ideas: the calm, layered surfaces of Obsidian and the clear materials and spacing of Apple apps. The document is always the brightest, calmest surface.

- **Default** is matte Obsidian: quiet panes, flat tonal layers, hairline borders and no shadows on the workspace. The refreshed look adds rounder panels, equal-height Settings cards and a calm top pill navigation in Settings. The ribbon, explorer, editor and AI rail sit as separate panes on a quiet canvas.
- **Glass** is Apple materials around one crisp writing sheet: translucent frosted panes, rounded corners, subtle top highlights and low-spread shadows. Glass Light is bright white glass over pale gray; Glass Dark is deep smoked glass.
- **Typography** is native for the interface. Folio uses the system font stack (`-apple-system`, `SF Pro`, `Segoe UI Variable` and fallbacks) and sets optical sizing, kerning and tabular numerals for counts and dates. The page title is 36px, reading text is 17px at a 680px measure, and labels are 11–12px. The Folio wordmark alone uses **Schibsted Grotesk Bold** (variable, weight 700, tracking `-0.04em`), bundled locally from `app/fonts/` with no Google Fonts request.
- **One accent at a time.** Tone in **Settings → Appearance** offers five palettes: Default (Forma blue `#5B7CFA`, with `#93A9FF` on dark and `#3653E6` on light), Green, Amber, Rose and Neutral. A tone recolors checkboxes, focus rings, selection, selected rows, primary buttons, links, the progress bar, the caret, AI helper accents and graph note nodes. There are no purple gradients, glow effects or sparkle icons. Red is kept for danger and errors only.
- **Progressive disclosure.** Reading and editing share one restrained control. Text size lives in the note “…” menu and the command palette. Tags stay as quiet chips with hover controls, and the explorer uses one “+” menu, a sort menu and hover/right-click actions.
- **Calm motion.** One shared set of timings and curves keeps movement between 150 and 300 ms. Menus and dialogs open from where you click and close with a quick collapse, Settings cards tilt toward the pointer, the Settings tab pill slides, tasks tick and rows stagger, long lists glide and view switches cross-fade. Reduced-motion settings replace movement with short fades.
- **Leaves logo.** The mark is three stacked sheets: a dark back sheet, a light-blue middle sheet and an off-white front sheet with a blue folded corner. The app tile is a squircle in ink `#0F1115`.

## Four looks

Folio has two independent look choices in **Settings → Appearance** — **Style** (Default or Glass) and **Mode** (Dark or Light) — plus **Tone** for the accent palette.

| | Dark | Light |
| --- | --- | --- |
| **Default** | ![Folio in Default Dark](docs/screenshots/default-dark.png) | ![Folio in Default Light](docs/screenshots/default-light.png) |
| **Glass** | ![Folio in Glass Dark](docs/screenshots/glass-dark.png) | ![Folio in Glass Light](docs/screenshots/glass-light.png) |

- **Default Dark** pairs ink `#0F1115` with matte `#151920` writing panes and off-white text `#F5F6F7`.
- **Default Light** pairs a quiet `#F5F6F7` canvas with a bright `#FCFCFD` writing pane and ink text `#14171C`.
- **Glass Dark** floats deep translucent panes over `#090B0F` with `#93A9FF` and `#5B7CFA` highlights.
- **Glass Light** floats white frosted panes over pale `#E7EAEE` with soft shadows and deep blue `#3653E6` accents.
- The look and tone are saved on this computer and restored before the first paint. The opening screen is always ink `#0F1115`, whatever look is chosen. Backups save the look and tone with the other settings.

## More of the app

| Settings | Command palette |
| --- | --- |
| ![Folio Settings with Appearance previews](docs/screenshots/settings.png) | ![Folio command palette](docs/screenshots/command-palette.png) |
| **Quick capture** | **To-do list** |
| ![Folio quick capture](docs/screenshots/quick-capture.png) | ![Folio to-do list](docs/screenshots/todo-list.png) |
| **AI Buddy** | **Loading screen** |
| ![Folio AI Buddy](docs/screenshots/ai-helper.png) | ![Folio loading screen with the Leaves mark and Forma credit](docs/screenshots/loading.png) |
| **Tone example (Green)** | **End of day review** |
| ![Folio with the Green tone in Default Dark](docs/screenshots/tone-green.png) | ![Folio end of day review](docs/screenshots/end-of-day-review.png) |
| **Sticky notes (Text)** | **Sticky notes (Tasks)** |
| ![Folio sticky notes in Text mode](docs/screenshots/sticky-notes.png) | ![Folio sticky notes in Tasks mode](docs/screenshots/sticky-notes-tasks.png) |

Settings is a calm dialog with a short section rail for **Appearance**, **Templates**, **Backups** and **Commands and controls**. Appearance holds Style, Mode, Tone and the Review log switch; the look previews are drawn from the same tokens as the app.

## Features

- **Notes** — Markdown notes with a calm reading view and a plain editing view. Headings, lists, quotes, code blocks and inline code render with editorial spacing. The title is the hero, followed by one quiet metadata line.
- **To-do lists** — dedicated todo notes plus task lists inside any note. A 2px blue progress line, 16px rounded-square checkboxes and a tabular count keep progress clear. Check tasks off, add tasks with Enter and clear completed items.
- **Sticky notes** — press `Alt+S` from anywhere to open a small paper slip over the app. Write what you need and close it with `Esc` or the close button; it saves as you type to `data/sticky-notes.json`, apart from the note vault, and never appears in the note list. Keep several notes in the tab row, use `+` for a new note and the trash button to delete the open note; one note is open at a time. A small Text / Tasks switch sits at the top of each note and the note remembers its choice. Tasks work like to-dos: press Enter for the next line, click the box to tick it, and ticked lines stay visible and marked. The **Sticky notes** command palette entry opens the stack and shows a small dot when sticky notes exist, and `Alt+S` is listed in **Settings → Commands and controls**.
- **Tags, pinning and sorting** — tag notes, filter by tag, pin important notes and sort by updated, created or title. The explorer has a sort menu and a “+” menu for a new note or todo list.
- **Wikilinks and backlinks** — link notes with `[[double brackets]]`. Backlinks appear at the bottom of the note.
- **Attachments** — paste or drag and drop an image or file into a note. Images sit inline in reading mode, and other files show as a quiet file chip with download and remove. Files are stored in `data/attachments/` next to the workspace file.
- **Note templates** — Interview Notes, Article Outline, Pitch and Daily Plan. Start one from the command palette or quick capture, and add or edit templates in **Settings → Templates**. There is no template gallery on screen.
- **Trash and Archive** — Delete moves a note to Trash for 30 days, where you can restore it or delete it forever. Archive hides a note from search, the explorer, the graph and AI Buddy without deleting it. Reach both from the command palette, the explorer footer or the note menu.
- **Print and PDF** — print a note or save it as PDF from the note menu or the command palette. One clean paper layout with the Leaves mark and blue accent.
- **Backups and restore** — Folio saves a local backup when you first open it each day, and you can run **Back up now** from **Settings → Backups** or the command palette. Backups live in `data/backups/` on your computer and hold notes, tasks, templates, attachments and your look settings. The last 10 are kept. Restore one in **Settings → Backups** or with **Restore a backup…** in the command palette: it asks first, saves a safety backup of your current data, then brings everything back. There is no cloud copy.
- **Note lock** — lock a note with a local passcode from its right-click menu or the command palette. A locked note shows a clean lock screen and its body stays hidden in the explorer, search, graph, print and AI Buddy until you unlock it for the session. Locked notes are never sent to Gemini. Lock it again with **Lock now**, or remove the lock with the passcode or a local reset if you forget it. The lock hides the note inside Folio only; it does not encrypt the note on disk, and locked text stays readable in `workspace.json` and in backups.
- **Search and command palette** — search notes and jump to them, or run commands such as new note, new from template, quick capture, sticky notes, focus mode, typewriter scrolling, lock or unlock a note, back up now, restore a backup, archive, Trash, print, panel toggles and graph view. The palette is a 560px floating panel with group labels, right-aligned key caps and a blue selection marker.
- **Commands and controls list** — open **Settings → Commands and controls** to see every shortcut and command in one quiet, read-only list, grouped by area.
- **Quick capture** — send a thought to the Inbox without leaving what you are doing. You can also start a note from a template here.
- **Focus mode and typewriter scrolling** — hide the rest of the workspace, leaving the title and body in a 680px column with 96px of top space. Typewriter scrolling keeps the active line near the middle of the screen.
- **AI Buddy** — a 304px utility rail with a plain “AI” monogram, quiet action rows and a simple composer. Summarize the current note, view your day, or ask a question about your vault. Powered by Google Gemini; the rest of the app works without a key.
- **Graph view** — see notes and wikilinks as a small force-directed graph with blue and soft-blue nodes. Click a node to open it.
- **Export** — copy a note as Markdown or export it as a `.md` file from the note menu. Attachment links stay in the Markdown as `attachments/<file>` paths.
- **Four looks** — Default Dark, Default Light, Glass Dark and Glass Light, with a restrained ink opening animation. Reduced-motion settings are respected.
- **Subtle motion** — quiet, quick movement across the app: menus and dialogs open from where you click and close like a collapsing card, Settings cards tilt toward the pointer, the Settings tab pill slides, task checkboxes tick, rows stagger in Settings and the end of day review, long lists glide, a wrong passcode shakes the lock dialog and view switches fade calmly. Shared timing stays between 150 and 300 ms. Reduced-motion settings keep only short fades.
- **Tone** — five accent palettes in **Settings → Appearance**: Default (Forma blue), Green, Amber, Rose and Neutral. One tone at a time recolors checkboxes, focus rings, selection, selected rows, primary buttons, links, the progress bar, the caret, AI helper accents and graph note nodes. The tone is saved on this computer and included in backups.
- **End of day review** — press `Ctrl+Shift+E` (`Cmd+Shift+E` on macOS) to open a quiet Today card. It lists notes edited today, newest first, and tasks changed today: the ones you ticked done and the ones still open that you touched. Click a note to open it, tick a task done from the card, or move a task to tomorrow. `Esc` or **Done** closes it. It adds no page or sidebar item and is listed in the command palette and in **Settings → Commands and controls**.
- **Local task log and due marker** — task changes (done, reopened and moved to tomorrow) are kept in `data/review-log.json` with timestamps. The file is local, never synced and safe to delete; a switch in **Settings → Appearance** turns the log on or off. Moving a task to tomorrow sets or adds a plain `@YYYY-MM-DD` marker at the end of the task line, shown quietly in the task row.
- **Loading credit** — the opening screen shows the Leaves mark and wordmark, a blue progress line, and a quiet “A Forma tool” line with the Forma logo in its blue-gem dark variant.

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
| `Ctrl+Shift+E` | End of day review |
| `Alt+N` | New note |
| `Alt+C` | Quick capture to Inbox |
| `Alt+S` | Open or close sticky notes |
| `F2` | Rename the open note |
| `Esc` | Close a dialog or leave focus mode |
| `Enter` | Add a task from the task field |

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS with CSS variables and semantic `.f-*` primitives in `app/globals.css` |
| Graph | `react-force-graph-2d` on a 2D canvas |
| AI | Google Gemini through `@google/genai` |
| Storage | Local files: `data/workspace.json`, `data/attachments/`, `data/templates.json`, `data/backups/`, `data/review-log.json` and `data/sticky-notes.json` |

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
- `review-log.json` holds the local task change log for the end of day review. It is created on the first task change, never synced, and safe to delete. Without it the review simply shows fewer tasks.
- `sticky-notes.json` holds sticky notes, apart from the note vault. It is created on the first sticky note, never synced, and ignored by Git.

Note lock is a privacy lock inside the app. It hides a locked note in Folio and keeps it out of AI Buddy, but it does not encrypt files on disk: locked note text stays readable in `workspace.json` and in backups.

Copy the `data/` folder to back up or move the whole vault, notes, attachments, templates, sticky notes and backups together. `data/attachments/`, `data/templates.json`, `data/backups/`, `data/review-log.json` and `data/sticky-notes.json` are ignored by Git; `data/workspace.json` is the tracked demo vault.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Type-check with `tsc --noEmit` |

## Project structure

```
app/                  App Router page, icons, global styles and API routes
  api/ai/             AI Buddy route (Gemini)
  api/attachments/    Save, serve and remove note attachments
  api/backups/        Create, list and restore local backups
  api/review/         Read and write data/review-log.json
  api/sticky/         Read and write data/sticky-notes.json
  api/templates/      Read and write data/templates.json
  api/workspace/      Read and write data/workspace.json
components/           AppShell, Ribbon, Explorer, Editor, BackupsPanel, LockDialog, PrintSheet, VaultDialog, Settings, ReviewDialog, StickyNotes, ...
data/workspace.json   Saved notes and tasks
data/sticky-notes.json  Local sticky notes (created on the first sticky note, ignored by Git)
data/review-log.json  Local task change log for the end of day review (created on first change, ignored by Git)
data/attachments/     Local attachments (created on first attach, ignored by Git)
data/templates.json   Edited templates (created on first change, ignored by Git)
data/backups/         Local backups (created on first open, ignored by Git)
docs/screenshots/     Workspace, Tone, review, sticky note and motion screenshots for the looks and key surfaces
lib/                  Store, backup, lock, Markdown, wikilinks, tags, attachments, templates, vault, review log, due dates, sticky notes, export and types
public/brand/folio/   Leaves mark, lockups, app tile exports, icons and banner
public/brand/forma/   Forma logo used on the loading screen
```

`components/AppShell.tsx` owns the workspace state, tabs and shortcuts. `lib/store.ts` owns reads and writes to the JSON store. `app/globals.css` holds the tokens and rules for all four looks; `app/design-refresh.css` holds the refreshed look, Tone palettes, end of day review and sticky note rules; `app/motion.css` holds the shared motion timings, animations and reduced-motion rules.

## Brand

The Folio logo is **Leaves**: three stacked sheets. On dark surfaces the back sheet is `#232A36`, the middle sheet is `#93A9FF`, the front sheet is `#F5F6F7` with a blue `#5B7CFA` folded corner, and a short ink line sits near the top left. On light surfaces the back sheet is `#E2E4E8`, the middle sheet is `#B9C6FF`, the front sheet is ink `#0F1115`, and the folded corner uses deep blue `#3653E6`. The app tile is a superellipse squircle in ink `#0F1115` with the mark centered at 0.78 of the tile.

The core palette is ink `#0F1115`, off-white `#F5F6F7`, light blue `#93A9FF`, blue `#5B7CFA` and deep blue `#3653E6`. These replace the old Folded F mark and violet accent everywhere: app icons, favicon, loading screen, sidebar, empty states, print header, README and docs.

The Folio wordmark is set in **Schibsted Grotesk Bold** (SIL Open Font License 1.1), bundled locally in `app/fonts/`. It is used only for the Folio wordmark in the app, print sheet and brand images; interface text keeps the native system font stack. The README banner, social preview and wordmark export all use the same font.

Brand files in `public/brand/folio/`:

- `folio-mark.svg` and `folio-mark-ink.svg` — vector Leaves marks for dark and light surfaces
- `folio-app-tile-1024.png`, `folio-app-tile-512.png`, `folio-app-tile-256.png`, `folio-app-tile-180.png`, `folio-app-tile-128.png`, `folio-app-tile-64.png`, `folio-app-tile-32.png`, `folio-app-tile-16.png` — squircle app tile exports
- `folio-icon-ink-1024.png` — transparent ink icon for light backgrounds
- `folio-loading-mark-1024.png` — Leaves mark for the opening lockup
- `folio-wordmark-dark.png` — Folio wordmark in Schibsted Grotesk Bold on ink
- `folio-banner-1600x420.png` — README banner export

The Forma logo (dark variant with the blue gem) lives in `public/brand/forma/` and appears with “A Forma tool” at the bottom of the loading screen.

## Status

Folio is an open-source project under the MIT License. It runs on your computer as a local-first app. There is no hosted version.

## License

MIT. See [LICENSE](LICENSE).
