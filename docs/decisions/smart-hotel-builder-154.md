# Smart Hotel Builder — incremental rollout 154

- Actual live RoomDesk, not the old accommodation preview routes.
- Existing type creation now generates a random internal code; existing type keys remain unchanged.
- The capability flag smartDistribution is false by default on pre-154 databases. With 154, managers can prepare mixed types for one selected floor, review and submit one atomic RPC. Existing single-type batch operations remain supported.
- Existing room catalog, location, type, inventory, session, authorization and pricing contracts are reused. SQL 154 adds a wrapper, not a new inventory source. The same request reference and unmodified command can be retried safely; conflicting commands fail and transaction errors roll back every group.
- CSV/template and Excel two-column paste are floor-level and use existing type names. This is not yet full XLSX ingestion. Only the inferred unit category, capacity, number of beds, wing and amenities supported by the existing schema can be saved.
- Production application of 154 needs explicit owner approval and successful isolated verification. No real data should be used for test creation.
- Not yet implemented: floor CRUD/reorder, saved server drafts, room-type bilingual/layout metadata, per-unit rates/photos, full workbook import, bulk editing, copy floors, independent building numbering, drag and drop. Existing edit/pause/move/rate/stay policy features remain reachable.
- Safe rollback: deploy the previous frontend; the migration still delegates all earlier commands without alteration. Do not blindly reverse migration history or remove operational records.

- The visual builder retains separate in-memory drafts per floor while switching between floors, shows floor capacity totals, and links existing unit cards to the authoritative room drawer. Drafts are not persisted across navigation or reload. The isolated portal browser acceptance exercises the new builder rather than the retired form.
