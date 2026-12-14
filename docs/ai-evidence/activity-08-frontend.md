# Activity 08 — Frontend engineering

The developer supplied the design lock and installed the seven client packages after Windows process launch failures. Code-Zero powered by Codex implemented and checked the client from baseline 1b53e43. The original Stage 4–5 verification scripts and Stage 6 suites remain unchanged.

- [Prompt excerpts](transcripts/activity-08-01-prompt.md)
- [Submitted plan](transcripts/activity-08-02-plan.md)
- [Implementation report](transcripts/activity-08-03-report.md)
- [Design tokens, mappings and manual acceptance](../DESIGN.md)

The code checks and local HTTP integration exercise different layers. The HTTP runner uses a Node cookie jar and temporary Vite middleware with an ephemeral Express upstream. It cannot verify browser cookie policies, DOM rendering, accessibility or visual fidelity.

## Final verification

The owner’s first manual build failed because `@fontsource-variable/inter/latin.css` did not resolve. The owner changed `client/src/index.css` to import `@fontsource-variable/inter`. Vite 8.4.2 then built 4,650 modules in 1.22 s and emitted Inter and Instrument Serif assets. JavaScript was 379.07 KB (120.84 KB gzip) and CSS was 22.67 KB (6.13 KB gzip).

The owner manually reviewed the application in a browser, reported that it worked correctly and was satisfied with the visual design. No automated browser testing was performed.

Code-Zero checked the saved import and reran lint and the five passing contract tests. The owner supplied the build measurements and browser feedback. The plan transcript uses relative paths to protect the local profile name.
