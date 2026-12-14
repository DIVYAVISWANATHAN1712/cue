# Cue — Quiet Premium

The workspace gives the next deadline priority, followed by stage counts and recent applications. The local pathway and reflective sphere are replaceable SVG artwork in PathwayArt. On small screens the form takes priority and the artwork is hidden.

## Locked palette

The source of truth is client/src/index.css. Run the Node contract tests after any palette change.

```css
:root {
  --color-background: #F7F7F2;
  --color-surface: #FFFFFF;
  --color-primary: #263E32;
  --color-primary-hover: #344F40;
  --color-ocean-blue: #0071E3;
  --color-indigo-violet: #4F46E5;
  --color-lavender: #F0EDFF;
  --color-sage: #DCE4D9;
  --color-sage-tint: #EDF1EA;
  --color-progress-green: #52745D;
  --color-stone: #EEEADF;
  --color-midnight: #1D1D1F;
  --color-text: #252B25;
  --color-text-secondary: #60685D;
  --color-text-muted: #747D6E;
  --color-border: #E1E4DD;
  --color-sidebar: #F0F1EB;
  --color-progress-inactive: #DDE1D9;

  --status-applied-bg: #E7F0FC;
  --status-applied-text: #0059B5;
  --status-assessment-bg: #F0EDFF;
  --status-assessment-text: #4F46E5;
  --status-interview-bg: #F5ECD9;
  --status-interview-text: #886329;
  --status-offer-bg: #DCEBDD;
  --status-offer-text: #326044;
  --status-rejected-bg: #F3E2DF;
  --status-rejected-text: #A0544C;
}
```

## Component mapping

| Surface | Treatment |
|---|---|
| Authentication | White form, sage and forest artwork, forest cue. wordmark and primary actions |
| Navigation | Sidebar neutral, sage selection, forest text, visible blue focus |
| Overview | Ivory canvas, forest Instrument Serif, italic “ahead.”, secondary Inter copy |
| Featured deadline | Midnight, white title and pill, sage secondary text, clock and actual local deadline |
| Stage distribution | Blue Applied, violet Assessment, warm Interview, progress green Offer and rose Rejected |
| Status | Each named badge uses its status pair with the small text exception below |
| Recruitment progress | Recorded previous steps have ocean circles and white checks. Recorded adjacent links are ocean. The current step has a white dot, violet node and lavender halo. Unconfirmed positions stay neutral. |
| Current stage | Lavender panel, violet eyebrow and real current stage, deadline only when present |

Use the 4, 8, 12, 16, 24, 32, 48 and 64 px spacing scale. Inter Variable handles controls and body copy. Instrument Serif regular and italic provide editorial emphasis. Both are self-hosted via Fontsource under OFL-1.1. Retain license notices with redistributed fonts. Sources are [Inter](https://fontsource.org/fonts/inter) and [Instrument Serif](https://fontsource.org/fonts/instrument-serif). Fallbacks are system sans and Georgia.

## Accessibility

Rejected text on its rose background measured about 4.33:1. Small badge text uses --ink-rejected-small (#954A43). The approved rose and original foreground token remain available for graphics. Small links on ivory use the darker applied text (#0059B5), with ocean decoration. Links on white can use ocean blue. All stages retain text labels. Dialogs use native modal behavior and initially focus Cancel. Reduced motion disables transitions. The sidebar becomes top navigation below 901 px and panels stack on small screens. Long progress tracks scroll within their region.

## Data rules

Summary rows mark only current position. Details use recorded transitions, preserve corrections in history and avoid filling skipped steps. Rejection branches from the preceding recorded stage. Application dates preserve the UTC date. Deadlines use local input and display with UTC instants on the wire. Unchanged deadlines are omitted from patches. A terminal stage can retain an inactive deadline.

The dashboard takes the first upcoming item and, if needed, searches deadline-ordered pages for a later active opportunity. Counts come from the dashboard endpoint. Each board stage has its own paging and keyboard-operable stage selector. No fabricated trends, fixed company examples, drag dependency or calendar.

## Build and owner review

The owner’s first manual build failed because `@fontsource-variable/inter/latin.css` did not resolve. The owner changed `client/src/index.css` to import `@fontsource-variable/inter`. Vite 8.4.2 then built 4,650 modules in 1.22 s and emitted Inter and Instrument Serif assets. JavaScript was 379.07 KB (120.84 KB gzip) and CSS was 22.67 KB (6.13 KB gzip).

The owner manually reviewed the application in a browser, reported that it worked correctly and was satisfied with the visual design. No automated browser testing was performed.

## Browser regression checklist

Check narrow mobile, tablet and desktop widths, zoom, keyboard focus and modal restoration, long text, correct local times, password visibility, cookie persistence after reload, protected redirects, authentication expiry, filtering and paging, board moves, notes and confirmed deletions. Check empty states, slow requests and errors. Compare the artwork, hierarchy and progress states with the visual reference when available.
