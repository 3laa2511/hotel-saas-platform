# HR implementation checkpoint — 2026-12-15
Status: **Development baseline substantially implemented; final acceptance remains open.** No production provisioning or deployment.

## Evidence and scope
| Capability | Evidence |
|---|---|
| Attendance, shifts, dispatch, leave, swaps, corrections, reports | Migrations 049–060; isolated database tests and previously successful web checks |
| Templates, inbox, directory, scoped device push | 061–064; isolated tests; real device delivery not verified |
| Invitation, scoped role revocation, departure, reinstatement, signup proof | 065–067; separate email confirmation and invitation acceptance; actual Auth mail delivery not verified |
| Recruitment and offers | 068–069; DB runs 49420746017 and 49421174005 successful; web 49421173873 successful |
| Individual performance and training | 070; DB 49421389293 and web 49421389105 successful |
| Document metadata | 071; DB 49421621977 successful; web 49421621528 pending at review |
| Appeals and internal certificates | 072; DB 49422302528 and web 49422302432 pending at review |
| Employee access | mobile housekeeping and live HR navigation; new CI required |

## Gates still open
- Latest full web and database CI for the final branch SHA, including role/navigation and mobile regression. Prior runs prove only their own commits.
- Disposable staging with real Auth email confirmation (SMTP, redirects, abuse protection; signup is disabled by default), and restricted scheduled push sender, VAPID, real opt-in and delivery/revocation checks. No real employee data in CI.
- HR metadata access and retention hold exist; actual document bytes, quarantine/malware scanning, private object storage, download authorization and retention/disposal operations remain open. B9 cross-domain storage gate in backend plan covers this infrastructure. Do not store sensitive employee documents in preview or public buckets.
- HR full catalogue: candidate consent withdrawal/retention, programme/class capacity, corrective reassessment after upheld appeal, full document ACL and access audit, privileged-role lifecycle, and remaining non-HR generic My Work preview. Payroll and accounting not changed. The four-language experience is partial for extended HR modules.
- Outstanding stale swap requests and correction history UX need review. No full product or commercial release claim.

## Progress metric
The existing 13 equal-weight representative workstream checklist remains 9/13 (69.2%) until HR is independently accepted. Counting HR would be 10/13 (76.9%). Neither figure is effort-weighted, full product coverage, nor production readiness. The B0–B10 delivery plan and original source catalogue remain authoritative; do not label a workstream complete just because a basic path exists.

## Closure update
073 resolves stale swap blockers and the 30-day correction candidate UX; DB 49423826423 and web 49423826414 passed. 074 adds the private PDF attachment boundary, operation-aware RLS, bounded web transfers, and an opt-in scanner worker; initial metadata RLS CI 49424403855 passed. Updated database and web runs require verification. See [private file staging acceptance](hr-file-staging-acceptance.md). Connected Supabase inventory did not contain a dedicated hotel project; no hosted migration, file upload, scanner credentials, email or push configuration was attempted. HR acceptance remains conditional on dedicated staging evidence and the full scope decisions above.
