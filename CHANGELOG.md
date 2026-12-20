# Changelog

All notable changes to Folio are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Minimal mode: a switch in **Settings → Appearance** that hides the ribbon, explorer, tab bar, AI Buddy, note headers, tags, status details and extra controls so the note fills the screen. It is independent of Style and Mode, so all four looks work, and it works with focus mode. Toggle it with `Ctrl+Shift+M`, the command palette, or the Settings switch. The choice is saved in `localStorage` and restored before first paint.
- Commands and controls now lists `Ctrl+Shift+M` for Minimal mode; README shortcuts and features updated.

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
