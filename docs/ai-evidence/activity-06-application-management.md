# Activity 06 — Application management and dashboard

The developer specified and approved the work, clarified concurrency, deadline classification and performance, and created the verification directory after a write failure. Claude Code prepared and revised the plan in CodeZero. After the provider switch, Code-Zero powered by Codex implemented the backend, wrote and ran verification, and prepared the documentation and evidence.

## Records

1. [Original request, available excerpt](transcripts/activity-06-01-original-task-prompt.md)
2. [Planning excerpts and developer clarifications](transcripts/activity-06-02-plan-messages.md)
3. [Approved plan](transcripts/activity-06-03-approved-plan.md)
4. [Implementation report and run output](transcripts/activity-06-04-implementation-report.md)

The original conversation was truncated during handoff. Excerpts are marked and missing text has not been reconstructed. The implementation report is a new record of the work.

## Reproduction

Follow the [README](../../README.md) and run `node server/verification/stage45-verify.mjs`. For the approved 22-file staged change, run `node server/verification/stage45-verify.mjs --hygiene` to check the staged paths, selected credential patterns and exclusion of server/.env. Pattern checks cannot establish the absence of all sensitive data.

Read the [API contract](../API.md) for alert and update semantics. Integration checks cover local MongoDB and HTTP only. Production, browser integration, sustained load and permanent regression coverage remain outside this activity.
