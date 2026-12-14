# Developer excerpts

> Fix only confirmed defects. Preserve existing design and API behavior wherever possible.

> Keep the production database validator strict. The isolated smoke-test harness must not introduce a production-accessible bypass for database safety checks.

> Verify the proposed Node 22.24.0 runtime exists and is supported before pinning it. Distinguish the locally tested Node 22.16.0 version from the intended deployment version.

> Ensure Render's build command installs frontend development dependencies required by Vite and Tailwind, even when NODE_ENV=production.

Selected verbatim excerpts only. Local paths, account identifiers and unrelated context omitted.

## Final verification message (14 December 2026)

> The proposed forced npm audit remediation changes the Jest version. Retain the tested dependency versions and document the development-only findings as a known maintenance limitation. Do not run forced upgrades.

> The Render Linux build command was accidentally entered in Windows PowerShell, which rejected the && separators before execution. This is a shell compatibility issue, not a build failure. Preserve the correct Render command.

> Distinguish Jest coverage from separate production smoke verification.

> Live Render HTTPS, reverse-proxy behavior and Atlas connectivity remain outstanding. Do not claim they have been verified.

The same message supplied the owner-executed results recorded in [Activity 09](../activity-09-production-readiness.md). Selected verbatim excerpts only.
