<!--
VERBATIM TRANSCRIPT: developer prompt, not a summary.
Source: the developer's review and refinement message sent to CodeZero after the first plan was
submitted, reproduced from the conversation as it was available to CodeZero when this file was
written (13 December 2026). The content between the two horizontal rules below is the message as
received. Only this comment and the rules were added.
-->

---

Stage 3 plan reviewed and approved, subject to the following implementation refinements.

1. For custom rate-limit keys, use express-rate-limit's supported IPv6-safe IP key generation. Do not concatenate raw req.ip into custom keys without proper normalization.

2. Validate JWT_SECRET and CSRF_SECRET using their decoded byte lengths. Reject malformed encodings and identical underlying secret bytes, even if represented using different encodings. Document that formatting checks cannot prove cryptographic randomness; use the secure generation command.

3. Ensure expired, malformed or tampered session cookies do not trap the browser in an unusable CSRF state. GET /api/auth/csrf must support safe recovery to a fresh pre-authentication context, allowing the user to log in again.

4. Document that the frontend should refresh and retry only explicit CSRF rejection responses where the request was rejected before business logic execution. Do not automatically retry arbitrary 403 responses or uncertain mutation failures.

5. Distinguish invalid authentication credentials or missing users from unexpected database failures. Infrastructure errors should reach the existing centralized error handler and return safe 500 responses rather than misleading 401 responses.

Add focused verification for these refinements within the existing verification script.

All other proposed architecture, dependencies, endpoints, cookie settings, password rules, rate limits, test database isolation and documentation are approved.

Proceed with the existing eight-task plan. Do not create another broad review or planning cycle.

Complete implementation and verification in one execution.

Preserve all previous scope restrictions, especially:

- Never read or modify the real server/.env.
- Never connect to Atlas.
- Use cue_test for synthetic authentication test records.
- Clean up only records created during verification.
- Do not modify the frontend.
- Do not commit.
- Report actual results and remaining limitations.

Provide the final implementation report and exact manual secret-generation command when finished.

---
