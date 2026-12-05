# Attendance CSV Import Integrity — 2026-12-05

- **Repository:** `3laa2511/hotel-saas-platform`
- **Branch:** `feat/mvp-foundation`
- **Scope:** Frontend preview validation only. No device integration, backend persistence, payroll calculation, or production attendance operation is implemented.

## Changes

- CSV headers are normalized case-insensitively and duplicate header names are rejected before row parsing. This prevents ambiguous input such as two `type` columns from being silently resolved to the first occurrence.
- The import preview stages each accepted event before validating the next row. It therefore checks duplicate source event IDs and duplicate shift punch types against both persisted preview events and earlier rows in the same file.
- File order is intentional: a valid check-in followed by a later check-out can be accepted, while an orphan checkout or duplicate check-in is rejected.
- Property, employee, assignment, active account, published shift, timezone, and chronological validations remain enforced by the attendance service.

## Automated coverage added

`apps/web/src/test/attendance.test.ts` covers:
1. Duplicate CSV headers.
2. A valid ordered check-in/check-out pair.
3. Duplicate source event IDs inside one file.
4. Duplicate punch types for the same shift using different source IDs.
5. Assignment/property mismatch.

## Limitations

- CSV import is still a local preview operation; it does not write to a server or connect to a fingerprint terminal.
- Device-specific signature verification, immutable server event storage, idempotency across multiple operators, and payroll/attendance policy calculations remain backend or policy work.
- This improves one part of the attendance frontend; it does not mark the attendance or HR decisions complete.
