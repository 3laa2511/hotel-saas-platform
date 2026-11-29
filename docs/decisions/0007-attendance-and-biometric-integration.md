# Decision Record 0007 — Multi-Method Attendance and Biometric Device Integration

**Project:** Hotel SaaS Platform  
**Status:** Attendance capture channels and device-agnostic file-import approach confirmed; hardware vendors, exact file formats, mobile verification policy, and exception rules remain to be selected.  
**Date recorded:** 2026-11-29

## 1. Confirmed direction

The attendance system will support multiple capture methods:
1. On-site fingerprint/biometric attendance devices as the primary intended source of punch events.
2. Exporting attendance data from the customer's existing fingerprint-device software and uploading the exported file into the platform as the initial device-agnostic integration path.
3. Authorized manual entry and correction by managers for exceptions, including a structured manual-entry screen and supported spreadsheet import.
4. Employee mobile attendance, subject to company policy and configured verification.

All methods feed a unified attendance domain. Each event retains its source, import batch or evidence reference, and audit history.

The customer is expected to have a way to retrieve attendance data from the fingerprint device, but the device brand, model, software, and export format are not yet known. The platform must therefore not depend on a particular vendor at this stage.

## 2. Device-agnostic file import

The initial implementation should provide an attendance import workflow that can accommodate common exported formats, subject to technical validation:
- CSV and XLSX where supported by the chosen import implementation.
- A downloadable standard template for manual preparation when the vendor's export cannot be mapped directly.
- A configurable column-mapping step to match vendor columns to employee/device identifier, punch date/time, timezone, and optional punch direction.
- A preview before committing the import.
- Validation feedback for unknown employee identifiers, invalid timestamps, missing required values, unsupported formats, and ambiguous records.
- Duplicate detection and safe re-import behavior.
- An import-batch history showing uploader, property, upload time, row counts, accepted/rejected rows, and validation outcome.
- A way to download rejected rows with actionable error reasons and correct/re-upload them.

The system must never silently discard rows or assume a vendor's column names or timestamp conventions. The import process should preserve the original uploaded file or a protected source reference according to approved retention policy, and preserve normalized raw events for audit.

If the vendor export format is later identified and stable, the platform may add a reusable vendor-specific mapping or automated connector without changing the unified attendance calculation domain.

## 3. Manual entry

Authorized managers and HR users may enter attendance events through a structured screen when records are missing or a device/mobile method is unavailable.

Manual entry should support employee, property, date, time, punch type where applicable, reason, and supporting note/reference. Every entry must be clearly marked as manual, attributed to the acting user, and subject to the configured review/approval policy. Manual entries must not be indistinguishable from imported device events.

## 4. Normalized event model and attendance calculation

The integration should normalize source events into a common format containing, where available:
- Device and property identifier.
- Device-side employee identifier and mapped platform employee.
- Event timestamp and timezone.
- Event type or punch direction, if the source provides it.
- Vendor event identifier or stable deduplication key.
- Source channel, import batch, and validation status.

- Preserve imported device events as source records; do not silently overwrite the original event.
- Normalize and process raw events into attendance punches and daily/shift attendance results.
- Calculate lateness, early departure, overtime, missing punches, and worked time from approved shift and attendance policies.
- Handle out-of-order events, duplicate imports, offline devices, clock drift, timezone changes, and failed synchronization.
- Corrections must create an auditable adjustment linked to the original event/result rather than erasing source evidence.
- Attendance calculations must use the property's configured timezone and effective-dated shift rules.

## 5. Future direct device integration

The platform should support multiple device vendors and models through a provider/adapter integration boundary rather than hard-coding one manufacturer's protocol.

Potential future integration mechanisms, depending on the selected device:
- Vendor API or SDK.
- Device/network protocol or vendor management software.
- A local connector/agent that securely forwards device events.
- Scheduled file import as the compatibility and initial rollout path.

The system must support employee-to-device identity mapping, device registration, property assignment, synchronization health, retry/reconciliation, and duplicate prevention when direct synchronization is introduced.

## 6. Mobile attendance

The platform will support mobile check-in/check-out where the company enables it.

Possible verification controls, configurable by policy, include:
- Authenticated employee account and registered device.
- Location permission and geofence around an approved worksite.
- GPS accuracy and plausibility checks.
- Server timestamp and device/network metadata.
- Optional manager review for exceptions or suspicious events.

Mobile location must not be treated as infallible proof of presence. The product should handle denied permissions, weak GPS, indoor positioning limitations, and connectivity failures with an explicit fallback workflow. Location collection should be limited to what is necessary for the attendance event; continuous employee tracking is not implied by this decision.

## 7. Manager-entered attendance and corrections

- Authorized managers may record missing attendance or submit corrections when a device or mobile method is unavailable or an exception occurs.
- Every manual entry/correction requires a reason and records the actor, timestamp, affected employee, property, date/time, and relevant before/after values.
- Where appropriate, the entry must be reviewed/approved by another authorized person under the approval matrix.
- Managers may act only within their assigned property/department scope.
- Manual entries must be clearly distinguishable from device and mobile events in reports and audit trails.

## 8. Device and biometric data protection

- Prefer storing attendance event references and vendor employee identifiers rather than collecting or retaining raw fingerprint images or biometric templates in the SaaS platform.
- Biometric enrollment and template storage should remain on the device or vendor system unless a separately approved legal, security, and privacy assessment justifies another design.
- Encrypt device-to-platform communication and protect connector credentials.
- Restrict access to attendance and device administration data by role and scope.
- Define retention, deletion, vendor access, and incident procedures before production rollout, subject to applicable law and client policy.

## 9. Still to be decided

- Existing and planned device brands/models and firmware.
- The actual attendance software, available export formats, and sample export file.
- Whether devices are installed per property, per entrance, or shared across sites.
- Vendor-specific column mapping and timestamp conventions after a sample file is reviewed.
- Whether synchronization is real-time, periodic, or file-based for each device.
- Mobile geofence radius, location accuracy rules, offline behavior, and device registration policy.
- Shift definitions, grace periods, overtime rules, breaks, overnight shifts, and missed-punch handling.
- Manual correction approval requirements and who may approve them.
- Applicable biometric/privacy requirements and data-retention schedule.

## 10. Implementation guardrails

- Do not assume every fingerprint device supports the same protocol or has a usable API.
- Do not block the initial attendance workflow on identifying or integrating a particular hardware brand.
- Do not silently discard import rows, accept ambiguous timestamps, or create duplicate punches on re-import.
- Do not require raw fingerprint images/templates to pass through or be stored in the SaaS platform by default.
- Do not treat GPS as definitive proof or enable continuous tracking by implication.
- Do not allow manual edits to erase source events or audit history.
- Do not calculate payroll directly from unreviewed raw punches; use validated attendance results and approved HR/payroll policies.
- Do not create device-specific production integrations until actual hardware models and vendor documentation are identified.
- Do not create database migrations or production changes until attendance policies and integration requirements are sufficiently specified and approved.
