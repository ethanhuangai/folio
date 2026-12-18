# Changelog

All notable changes to Folio are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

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
