# Changelog

All notable changes to Folio are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [2.3.0] — 2026-12-24

A small feature release: sticky notes that sit over the app, apart from the note vault.

### Added

- Sticky notes: press `Alt+S` to open a small paper slip over the app from anywhere. Write what you need and close it with `Esc` or the close button. Notes save as you type to `data/sticky-notes.json` with no Save button. They never appear in the note list and never need a title.
- A sticky note stack: the tab row switches between notes, `+` adds a new note and the trash button deletes the open note. One note is open at a time.
- Text / Tasks switch at the top of each sticky note. New notes start as Text and remember their choice. Tasks work like Folio to-dos: Enter adds the next line, click the box to tick it, and ticked lines stay visible and marked.
- **Sticky notes** command palette entry that opens the stack, with a small dot when sticky notes exist. `Alt+S` is listed in **Settings → Commands and controls**.
- Fresh 1440×900 screenshots of sticky notes in Text and Tasks mode, and a refreshed command palette screenshot in `docs/screenshots/`.
- Release `v2.3.0` and updated README and CHANGELOG.

### Changed

- README updated for sticky notes, the `Alt+S` shortcut, the sticky note stack, the Text / Tasks switch, `data/sticky-notes.json`, the command palette entry and the new screenshots, with a 2.3.0 version badge.
- `.gitignore` ignores `/data/sticky-notes.json`.
- `package.json` and `package-lock.json` are version 2.3.0.

[2.3.0]: https://github.com/ethanhuangai/folio/releases/tag/v2.3.0

## [2.2.0] — 2026-12-23

A motion release: quiet, Apple-like movement across menus, Settings, tasks and lists, with reduced-motion support.

### Added

- Subtle motion layer in `app/motion.css` with one shared set of timings and curves, kept between 150 and 300 ms. Menus and dialogs open from where you click and close like a collapsing card. Settings look cards tilt toward the pointer, the Settings tab pill slides and retargets mid-move, task checkboxes squash and tick, rows in Settings, task lists and the end of day review stagger in, long lists glide with momentum, a wrong passcode shakes the lock dialog, and view switches cross-fade calmly.
- Reduced motion: with `prefers-reduced-motion: reduce`, the new movement becomes a 100 ms fade and transforms, card tilt and the lock shake are turned off.
- Fresh 1440×900 screenshots of the motion moments in `docs/screenshots/animations/`.
- Release `v2.2.0` and updated README and CHANGELOG.

### Changed

- README updated for the motion pass and reduced-motion support, with a 2.2.0 version badge.
- `package.json` and `package-lock.json` are version 2.2.0.

[2.2.0]: https://github.com/ethanhuangai/folio/releases/tag/v2.2.0

## [2.1.0] — 2026-12-22

A focused release: refreshed Default and Glass looks, five Tone palettes, the new wordmark font and the end of day review.

### Added

- Tone setting in **Settings → Appearance** with five accent palettes: Default (Forma blue), Green, Amber, Rose and Neutral. One tone at a time recolors checkboxes, focus rings, selection, selected rows, primary buttons, links, the progress bar, the caret, AI helper accents and graph note nodes. Saved locally as `folio.tone.v1` and included in backups.
- End of day review: `Ctrl+Shift+E` (`Cmd+Shift+E` on macOS) opens a quiet Today card with notes edited today, newest first, and tasks changed today. Tick a task done from the card or move it to tomorrow. `Esc` or **Done** closes it. Listed in the command palette and in **Settings → Commands and controls**.
- Local task log at `data/review-log.json` records task changes (done, reopened, moved to tomorrow) with timestamps. A switch in **Settings → Appearance** turns the log on or off. The file is local, never synced and safe to delete.
- Plain `@YYYY-MM-DD` due marker at the end of a task line with a quiet label in task rows. Moving a task to tomorrow sets or replaces the marker.
- New wordmark font: **Schibsted Grotesk Bold** (variable TTF, weight 700, tracking `-0.04em`, SIL Open Font License 1.1), bundled locally with `next/font/local`. It is used only for the Folio wordmark in the loading screen, explorer brand, end of day review, print sheet, README banner, social preview and wordmark export. No Google Fonts request.
- Fresh 1440×900 screenshots for all four looks, a Green tone example, the end of day review, Settings, command palette, quick capture, to-do list, AI Buddy and the loading screen.
- Release `v2.1.0` and updated README and CHANGELOG.

### Changed

- Refreshed Default and Glass looks: rounder panels, equal-height Settings cards, a top pill Settings navigation and a hover-hidden explorer footer.
- README updated for the Tone setting, refreshed looks, bundled wordmark font, end of day review, local task log and due marker.
- README banner, social preview and `folio-wordmark-dark.png` redrawn with the Schibsted Grotesk Bold wordmark while keeping the Leaves mark, layout and palette.
- `package.json` and `package-lock.json` are version 2.1.0.

[2.1.0]: https://github.com/ethanhuangai/folio/releases/tag/v2.1.0

## [2.0.0] — 2026-12-22

A major release: the Apple × Obsidian redesign and the new Leaves logo.

### Added

- Apple × Obsidian visual system: matte Default panes and frosted Glass materials around one crisp writing sheet, with a shared token set in `app/globals.css`.
- Four looks kept and refined: Default Dark, Default Light, Glass Dark and Glass Light. Default uses sharp 4px panes, flat layers and hairlines; Glass uses translucent panes, 14px corners, subtle highlights and low-spread shadows.
- Native typography with the system font stack, no web font, a 36px page title, 17px reading text at a 680px measure, 16.5px writing text, tabular numerals and tight heading tracking.
- Forma blue accent system: `#5B7CFA`, `#93A9FF` on dark and `#3653E6` on light. Violet and purple gradients are removed from the interface, graph, loading screen and print sheet.
- Two-pane Settings dialog with a 168px section rail (Appearance, Templates, Backups, Commands and controls) and look previews drawn from the same tokens as the app.
- Progressive disclosure: text size moved to the note “…” menu and command palette, save state shown as a quiet icon, tags with hover removal and a “+ Tag” control, explorer “+” and sort menus, hover note actions, AI monogram and quiet action rows, and close buttons on active tabs.
- Leaves brand mark replacing the Folded F everywhere: new vector marks, app tile exports, favicon, Apple icon, loading screen, sidebar, empty state, print header, README banner and docs images.
- New screenshots for all four looks, Settings, command palette, quick capture, to-do list, AI Buddy and the loading screen.
- Release `v2.0.0` and updated README and CHANGELOG.

### Changed

- Note title now leaves room for descenders such as “y” and “g” on Windows display metrics.
- Print stylesheet now uses blue accents and the Leaves mark.
- Loading screen keeps its layout, wordmark, blue progress line, “A Forma tool” credit and reduced-motion behavior with the new Leaves assets.
- README rewritten for the new design, the four looks, native typography, Settings, the Leaves mark and the updated brand folder layout.
- `package.json` and `package-lock.json` are version 2.0.0.

### Removed

- Folded F logo lockups and the old purple-era brand assets.
- Purple gradients, sparkle icons and the old Glass card and pill styling.

[2.0.0]: https://github.com/ethanhuangai/folio/releases/tag/v2.0.0

## [1.3.0] — 2026-12-20

A quiet feature release: local backups and restore, a passcode note lock, and a small Forma credit on the loading screen.

### Added

- Local backups in `data/backups/`: one folder per backup with notes, tasks, templates, attachments and saved look settings. A daily backup runs on first open, **Back up now** is in Settings and the command palette, and the last 10 backups are kept. Restore from **Settings → Backups** with a confirmation; a safety backup of current data is saved first. Command palette entries: **Back up now** and **Restore a backup…**. `lib/backup.ts`, `app/api/backups/route.ts`, `app/api/backups/restore/route.ts` and `components/BackupsPanel.tsx`.
- Note lock: lock a note with a local passcode from the note right-click menu or the command palette. Locked notes show a lock screen and hide their body in the explorer, search, graph, print and AI Buddy until unlocked for the session. Locked notes are never sent to Gemini. Use **Lock now** to lock again, remove the lock with the passcode, or use the local **Forgot passcode?** reset. Passcode data is a salted PBKDF2-SHA256 hash stored in `workspace.json`. The lock is a privacy lock inside the app: it hides the note in Folio and does not encrypt files on disk. `lib/lock.ts`, `components/LockDialog.tsx`.
- Loading screen has a quiet "A Forma tool" credit with the Forma logo (dark variant, blue gem) near the bottom. It fades in early so it stays readable for the whole loading screen, and respects reduced motion. `public/brand/forma/forma-logo-dark.png`.

### Changed

- Commands and controls dialog, README and `.gitignore` updated for backups and note lock.
- `package.json` and `package-lock.json` are version 1.3.0. README updated for backups, note lock, the loading credit and the current `data/` layout.

## [1.2.0] — 2026-12-19

A small polish release before Folio goes public.

### Added

- Settings has a quiet **Commands and controls** button. It opens a read-only, scrollable list of every keyboard shortcut and command in the app, grouped by area (General, Search and navigation, Notes, Editing, AI Buddy). Close it with the close button, Esc or a click outside.
- `components/CommandsDialog.tsx`.
- README mentions the commands and controls list.

### Changed

- README look screenshots retaken for 1.1 with the current explorer footer: "4 files" plus small Archive and Trash links.
- README Status now describes the public source release. The requirement is Node.js 20.9 or newer, and the Environment section links to where to get a Gemini API key.
- Repository links point to `ethanhuangai/folio`; `LICENSE` uses Ethan Huang, and `package.json` lists the repository, homepage and issue tracker.

## [1.1.0] — 2026-12-19

A quiet feature pass: attachments, templates, Trash and Archive, and print.

### Added

- Attachments: paste or drag and drop an image or file into a note. Files are saved to `data/attachments/` through `app/api/attachments`. Images show inline in reading mode; other files show as a file chip with download and remove. Removing an attachment strips its link from the note and deletes the stored file.
- Note templates: Interview Notes, Article Outline, Pitch and Daily Plan. Start one from the command palette (`New from template: …`) or from quick capture. Add, edit or delete templates in Settings; changes are saved to `data/templates.json`.
- Trash and Archive: Delete moves a note to Trash for 30 days, where it can be restored or deleted forever. Archive hides a note from search, the explorer, the graph and AI Buddy without deleting it. Open Archive or Trash from the command palette or the explorer footer, or use the note menu and the explorer right-click menu.
- Print and PDF export: one clean paper layout with the Folded F mark and the purple accent for the browser print dialog and Save as PDF. Start it from the note menu or the command palette.
- `lib/attachments.ts`, `lib/templates.ts`, `lib/vault.ts`, `components/PrintSheet.tsx` and `components/VaultDialog.tsx`.

### Changed

- The explorer footer has small Archive and Trash links; counts show only when they are not empty.
- `.gitignore` excludes `/data/attachments/` and `/data/templates.json`, so local files and edited templates are not committed.
- Backup: copy the `data/` folder to keep notes, attachments and templates together.
- README updated for the new features, storage layout and project structure.

[1.3.0]: https://github.com/ethanhuangai/folio/releases/tag/v1.3.0
[1.2.0]: https://github.com/ethanhuangai/folio/releases/tag/v1.2.0
[1.1.0]: https://github.com/ethanhuangai/folio/releases/tag/v1.1.0

## [1.0.0] — 2026-12-18

First tagged release.

### Added

- Notes and to-do lists stored in `data/workspace.json`, with reading and editing views, Markdown rendering, tags, pinning, sorting, wikilinks and backlinks.
- Four looks: Default Dark, Default Light, Glass Dark and Glass Light. Settings → Appearance has separate Style (Default / Glass) and Mode (Dark / Light) choices, saved in `localStorage` and restored before first paint.
- Glass style: floating frosted panels, squircle corners, pill ribbon and tab bar, circular buttons, blur, highlights and soft shadows. Glass Dark is black glass; Glass Light is bright white glass on pale gray.
- AI Buddy with Summarize Current Note, View My Day and free-form questions, powered by Google Gemini.
- Search and command palette, quick capture to Inbox, focus mode, typewriter scrolling, graph view, and copy or export as Markdown.
- Folded F brand assets: logo lockups, app tile exports and SVG mark in `public/brand/folio/`.
- Opening logo animation, navigation motion and reduced-motion support.
- `README.md` with features, looks, shortcuts, stack, setup and project structure.
- `.env.example` for the Gemini key.
- `CHANGELOG.md`, `LICENSE` (MIT) and workspace screenshots in `docs/screenshots/`.

### Changed

- Theme handling split into independent Style and Mode attributes (`data-style`, `data-mode`). Old saved values migrate: `dark` → Default + Dark, `glass` → Glass + Dark, `light` → Default + Light.

### Security

- `.gitignore` excludes `.env`, `.env.local`, local logs, tool folders and test screenshots.

[1.0.0]: https://github.com/ethanhuangai/folio/releases/tag/v1.0.0
