# Changelog

## 0.1.0 — 2026-12-23

Initial standalone release extracted from PIGUI.

- Free-only agentic game pipeline for Web (TypeScript + Vite + Three.js) and Unity.
- Deterministic gameflow phases: intake → style → assets → gameplay → evidence → final.
- Structured contracts for gameplay, screen-flow, copy, audio coherence, UI semantics/palette, save, controls, feel, perf/QA and attribution.
- Real Playwright capture/verify with flow-state screenshots, held input actions and freshness hashes.
- Asset broker and provenance/license gates; no paid asset providers or paid generation APIs.
- Self-contained skills in `.agents/skills/` with third-party Apache-2.0 notices.
- One-command installer for new projects and existing projects (`install.mjs`), designed to be driven by an AI agent from a git URL.
