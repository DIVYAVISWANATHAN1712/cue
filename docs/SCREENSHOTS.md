# Cue — Screenshot Evidence Checklist

**Status (14 December 2026):** Seven genuine desktop screenshots were uploaded to [`docs/screenshots/`](screenshots/README.md) and verified against the GitHub directory listing. The optional mobile preview (`06-mobile.png`) has not been supplied. The remaining instructions are for future screenshot updates. Use only sample companies and a dedicated test account; do not fabricate evidence or commit credentials.

## Recommended screenshot set

| File to add under `docs/screenshots/` | Screen to capture | What it demonstrates |
|---|---|---|
| `01-login.png` | Login or registration screen | Brand identity, accessible form, responsive authentication layout |
| `02-dashboard.png` | Populated dashboard | Stage totals, upcoming deadline and navigation |
| `03-application-list.png` | Application list with sample records | Search/filter and clear information hierarchy |
| `04-pipeline-board.png` | Board with records in different stages | Recruitment pipeline and stage labels |
| `05-application-detail.png` | One application detail | Recorded progress, stage history and round notes |
| `06-mobile.png` | Browser responsive/device mode at roughly 390px width | Narrow-screen layout; label this a **responsive preview** if it is not a physical-device test |
| `07-codezero-activity.png` | CodeZero VS Code interface showing an actual relevant activity | Genuine use of the AI code-assistance tool |
| `08-codezero-git-history.png` | Actual CodeZero Git Tree view alongside Cue Express source | Inspectable commit history and code context; not a screenshot of a completed test |

Use concise, readable crops with no irrelevant desktop background; do not crop away errors if documenting a failed check. A screenshot of passing tests should correspond to the exact executed command and outcome.

## Preparation

1. Sign in with a disposable review account (not your main credentials). Use fictional company records and future deadlines.
2. Capture screenshots at desktop scale where labels remain legible.
3. For CodeZero evidence, open the actual VS Code extension history and display the relevant activity, prompt, generated changes or observed output. If no history is available, **do not recreate or invent** it.
4. Mask email addresses, personal file paths, session information and database details if visible. Do not include API tokens or secret values anywhere.
5. Add screenshots in `docs/screenshots/` locally, then commit and push them. GitHub's **Add file → Upload files** can also upload into that folder once it exists.

## Markdown embed examples

The [project screenshot gallery](screenshots/README.md) now includes all seven uploaded images. After the corresponding image actually exists, you can also add the Markdown line to the main README:

```md
![Cue dashboard showing real sample data](docs/screenshots/02-dashboard.png)
```

```md
![CodeZero extension showing documented implementation activity](docs/screenshots/07-codezero-activity.png)
```

These seven image files are committed; additional image embeds should only reference files that really exist.

## CodeZero evidence notes

The authoritative written history is [CODE0_USAGE.md](CODE0_USAGE.md), supported by [activity evidence and transcripts](ai-evidence/). Suggested caption, only if the screenshot actually supports it:

> CodeZero in VS Code: developer-supervised architecture review and implementation, followed by independent testing and documented engineering decisions.

Do not imply that screenshots of ChatGPT, Render, Atlas or GitHub represent CodeZero activity. The production cloud deployment was configured separately from the VS Code extension.

## Optional walkthrough video

A short screen recording can show registering a disposable account, adding an application, changing its stage, recording a note and viewing the dashboard. Record only if there is time and if the submission accepts additional links. Avoid account information and hidden configuration pages.

## What remains unverified

A responsive browser preview is not proof of physical-device compatibility; a successful manual walkthrough is not equivalent to automated end-to-end browser regression testing. Report the checks actually performed.

## 14 December 2026 supplied screenshot set

Seven screenshots were shared in the conversation and assembled into a ZIP with these mapped filenames: `01-login.png`, `02-dashboard.png`, `03-application-list.png`, `04-pipeline-board.png`, `05-application-detail.png`, `07-codezero-activity.png`, `08-codezero-git-history.png`. All seven files have since been uploaded into `docs/screenshots/`; the gallery now references those committed PNG assets.

The detail screenshot shows the notes editor with zero notes; do not caption it as proof that a note was saved. The Git Tree screenshot shows commit history rather than test execution; use the text test report for test evidence. The CodeZero interface screenshot includes a user-local Windows path; consider cropping or masking it before making that particular image public.
