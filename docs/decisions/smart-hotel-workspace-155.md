# Smart Hotel Workspace 155
- Adds a capability-gated hotel workspace with building overview, full-hotel XLSX/CSV/TSV import (100 units per atomic operation), mapped named columns, row diagnostics, preview and confirmation.
- Uses only existing buildings, floors, and types. New types/buildings continue through existing setup forms. XLSX uses an explicit text-format template, rejects numeric room identifiers that may have lost leading zeros and rejects multiple worksheets rather than silently skipping sheets. Persistent drafts are not yet supported.
- Bulk location/type, capacity, pause/resume changes reuse existing reservation, stay, maintenance and optimistic revision guards. Any failure rolls back every change. Existing identifiers, room records and pricing contracts are preserved.
- Building name changes, floor additions and ordering use optimistic checks; removal/rename of existing floor labels is blocked to prevent orphaned locations under concurrent legacy operations.
- Operation replay uses the existing scoped request table and audit logs. No new table or data deletion. Production migration requires explicit approval, SQL rehearsal and full CI.
