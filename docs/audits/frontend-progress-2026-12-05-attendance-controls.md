# Attendance actor identity controls — 2026-12-05

- Manual attendance punch submission now stops when there is no active employee identity and passes the real active employee ID as the actor.
- Approved-leave attendance exception review now requires a real active employee reviewer ID; the former synthetic `preview-manager` fallback is removed.
- The review action remains manager-only and requires a review note.
- Correction proposal creation and review already require requester/reviewer identities, a separate reviewer, and a note.
- These are frontend preview safeguards only. They do not replace server-side authorization, durable audit storage, trusted identity, or tamper-resistant event records.
