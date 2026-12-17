# Dedicated hotel HR scanner deployment package

This is a staging-only deployment template, not an installed service. Do not use the web server, a shared employee workstation, production, or another Supabase project. No paid host is provisioned by this change.

1. On a dedicated, patched Linux VM, create a non-login system user/group hotel-hr-scanner. Install a reviewed Bun runtime at /usr/local/bin/bun, ClamAV and qpdf. Configure official freshclam updates independently and verify the current signature database and tool versions. Use only reviewed source at the exact accepted commit, root-owned and read-only at /opt/hotel-hr-scanner.
2. Provision a verified synthetic machine Auth account through supported Supabase Auth administration. No hotel memberships or elevated application roles. Verify the account, then explicitly enable its UUID in hotel_private.hr_file_scanners using an authorized staging owner connection. Never use a service-role key in this process.
3. Copy staging.env.example into /etc/hotel-hr-scanner/staging.env, root:root 0600. Fill the publishable key and machine credentials via an approved secret channel. Preserve the dedicated project pin. Leave enabled=false initially. Never add passwords to Git or chat.
4. Install the service/timer files under /etc/systemd/system. Verify with systemd-analyze verify. Before enabling the timer, run the scanner --check under the same dedicated identity/configuration via a reviewed temporary oneshot unit. Require current signatures and the scanner readiness response. Verify the host's egress policy and resource limits, then enable the scanner flag and run a single supervised scan. Only after verification enable the timer.
5. Keep the web upload feature off for normal users. For isolated hosted acceptance only, use a local staging build with synthetic accounts and temporarily enable its upload flag; never enable shared Preview/Production during this gate. Complete the mandatory clean/rejected/quarantine and Storage denial checks in docs/audits/hr-file-staging-acceptance.md.
6. On incident: stop/disable the timer, turn off the worker flag, disable its allowlist entry and revoke machine sessions via supported Auth controls. Keep rejected files quarantined; do not delete storage metadata directly.

The unit limits CPU, memory, devices, file writes and privilege escalation. It does not by itself enforce a network destination allowlist or isolate a compromised native parser from its same-UID parent. Before enabling, enforce dedicated host isolation and parser sandboxing and restrict network egress to required Supabase endpoints (signature update service separately). Verify resource usage on the target host. No claim of complete sandboxing or production readiness.

For real-session HR acceptance, on an authorized operator machine with dependencies installed, export only the dedicated staging URL and publishable key, and run from apps/web:

    bash scripts/hr-staging-acceptance.sh < /secure/location/qa-fixtures.json

Use a protected file with only synthetic fixture credentials matching the existing schema of hr-session-acceptance.mjs. The launcher builds a private loopback preview, disables file storage, runs the existing acceptance checks and cleans up the child and transient logs. This does not provision the independent HR reviewer, or perform storage/antivirus acceptance.

## No-paid-subscription rule
Use an existing suitable isolated Linux device/VM instead of renting compute. Do not enable the worker without its actual acceptance checks. See [project cost policy](../../docs/operations/zero-paid-subscription-policy.md).
