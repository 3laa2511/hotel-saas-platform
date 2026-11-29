# Decision Record 0007 — Multi-Method Attendance and Biometric Device Integration

**Project:** Hotel SaaS Platform  
**Status:** Attendance capture channels confirmed; hardware vendors, integration protocol, mobile verification policy, and exception rules remain to be selected.  
**Date recorded:** 2026-11-29

## 1. Confirmed direction

The attendance system will support multiple capture methods:
1. On-site fingerprint/biometric attendance devices as the primary intended method.
2. Employee mobile attendance, subject to company policy and configured verification.
3. Authorized manager-entered attendance as an exception/correction path.

All methods feed a unified attendance domain. The platform must retain the original source and evidence/reference for each attendance event.

## 2. Biometric device integration

The platform should support multiple device vendors and models through a provider/adapter integration boundary rather than hard-coding one manufacturer's protocol.

Potential integration mechanisms, depending on the selected device:
- Vendor API or SDK.
- Device/network protocol or vendor management software.
- A local connector/agent that securely forwards device events.
- Scheduled file import (such as CSV) as a compatibility or initial rollout path.

The integration should normalize vendor-specific events into a common format containing, where available:
- Device and property identifier.
- Device-side employee identifier.
- Event timestamp and timezone.
- Event type or punch direction, if the device provides it.
- Vendor event identifier or stable deduplication key.
- Import/synchronization metadata and validation status.

The system must support employee-to-device identity mapping, device registration, property assignment, synchronization health, retry/reconciliation, and duplicate prevention.

## 3. Raw events and attendance calculation

- Preserve imported device events as source records; do not silently overwrite the original event.
- Normalize and process raw events into attendance punches and daily/shift attendance results.
- Calculate lateness, early departure, overtime, missing punches, and worked time from approved shift and attendance policies.
- Handle out-of-order events, duplicate imports, offline devices, clock drift, timezone changes, and failed synchronization.
- Corrections must create an auditable adjustment linked to the original event/result rather than erasing source evidence.
- Attendance calculations must use the property's configured timezone and effective-dated shift rules.

## 4. Mobile attendance

The platform will support mobile check-in/check-out where the company enables it.

Possible verification controls, configurable by policy, include:
- Authenticated employee account and registered device.
- Location permission and geofence around an approved worksite.
- GPS accuracy and plausibility checks.
- Server timestamp and device/network metadata.
- Optional manager review for exceptions or suspicious events.

Mobile location must not be treated as infallible proof of presence. The product should handle denied permissions, weak GPS, indoor positioning limitations, and connectivity failures with an explicit fallback workflow. Location collection should be limited to what is necessary for the attendance event; continuous employee tracking is not implied by this decision.

## 5. Manager-entered attendance and corrections

- Authorized managers may record missing attendance or submit corrections when a device or mobile method is unavailable or an exception occurs.
- Every manual entry/correction requires a reason and records the actor, timestamp, affected employee, property, date/time, and relevant before/after values.
- Where appropriate, the entry must be reviewed/approved by another authorized person under the approval matrix.
- Managers may act only within their assigned property/department scope.
- Manual entries must be clearly distinguishable from device and mobile events in reports and audit trails.

## 6. Device and biometric data protection

- Prefer storing attendance event references and vendor employee identifiers rather than collecting or retaining raw fingerprint images or biometric templates in the SaaS platform.
- Biometric enrollment and template storage should remain on the device or vendor system unless a separately approved legal, security, and privacy assessment justifies another design.
- Encrypt device-to-platform communication and protect connector credentials.
- Restrict access to attendance and device administration data by role and scope.
- Define retention, deletion, vendor access, and incident procedures before production rollout, subject to applicable law and client policy.

## 7. Still to be decided

- Existing and planned device brands/models and firmware.
- Whether devices are installed per property, per entrance, or shared across sites.
- Available vendor protocols, management software, network access, and export formats.
- Whether synchronization is real-time, periodic, or file-based for each device.
- Mobile geofence radius, location accuracy rules, offline behavior, and device registration policy.
- Shift definitions, grace periods, overtime rules, breaks, overnight shifts, and missed-punch handling.
- Manual correction approval requirements and who may approve them.
- Applicable biometric/privacy requirements and data-retention schedule.

## 8. Implementation guardrails

- Do not assume every fingerprint device supports the same protocol or has a usable API.
- Do not require raw fingerprint images/templates to pass through or be stored in the SaaS platform by default.
- Do not treat GPS as definitive proof or enable continuous tracking by implication.
- Do not allow manual edits to erase source events or audit history.
- Do not calculate payroll directly from unreviewed raw punches; use validated attendance results and approved HR/payroll policies.
- Do not create device-specific production integrations until actual hardware models and vendor documentation are identified.
- Do not create database migrations or production changes until attendance policies and integration requirements are sufficiently specified and approved.
