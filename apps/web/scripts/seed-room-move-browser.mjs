import assert from "node:assert/strict";
import { readFileSync, writeFileSync, realpathSync } from "node:fs";
import { join, relative, isAbsolute } from "node:path";

// CI-only fixture overlay. Never invoke against the deployed or working source tree.
assert.ok(process.env.RUNNER_TEMP && process.env.GITHUB_WORKSPACE && process.argv[2], "An isolated CI archive is required");
const temp = realpathSync(process.env.RUNNER_TEMP);
const root = realpathSync(process.argv[2]);
const path = relative(temp, root);
assert.match(path, /^hotel-move\.[^/]+\/apps\/web$/);
assert.ok(!path.startsWith("..") && !isAbsolute(path));
const workspace = realpathSync(process.env.GITHUB_WORKSPACE);
assert.ok(root !== workspace && !root.startsWith(workspace + "/"));
function replace(file, before, after) {
  const target = join(root, "src/fixtures", file);
  const source = readFileSync(target, "utf8");
  assert.equal(source.split(before).length, 2, "Fixture anchor changed: " + file);
  writeFileSync(target, source.replace(before, after));
}
const a001 = '  { id: "A001", buildingId: "BLD-B", floor: 0, roomTypeId: "RT-DLX-T", occupancy: "vacant", housekeeping: "clean", maintenance: "clear", maxOccupancy: 3 },';
replace("property-catalog.ts", a001, a001 + '\n' + a001.replace('"A001"', '"A002-E2E"'));
replace("room-operations-preview.ts", "initialVerificationRound, type VerificationRound", "initialVerificationRound, inventoryCatalogue, type VerificationRound");
replace("room-operations-preview.ts", "    const maintenance = createMaintenanceFixture();", `    const maintenance = createMaintenanceFixture();
    const baseline = housekeeping.tasks.find((task) => task.roomId === "A001" && task.status === "passed");
    if (!baseline) throw new Error("Passed housekeeping fixture required");
    const replacement: HousekeepingTask = { ...baseline, id: "HK-E2E-MOVE-APPROVED", roomId: "A002-E2E",
      checklist: baseline.checklist.map((item) => ({ ...item, done: true })),
      events: [{ id: "HK-E2E-MOVE-APPROVED-E1", at: "2026-12-09T10:00:00Z", actor: "Test inspector", action: "Inspection passed — isolated synthetic fixture" }] };
    const approved: VerificationRound = {
      ...initialVerificationRound, id: "VR-E2E-MOVE-APPROVED", title: "Synthetic replacement-room inventory", status: "approved",
      rooms: ["A002-E2E"], coordinator: "test.coordinator", verifier: "test.verifier", reviewer: "test.reviewer", approver: "test.approver",
      observations: inventoryCatalogue.map((item) => ({
        id: "OBS-E2E-" + item.id, itemId: item.id, roomId: "A002-E2E", outcome: "present", condition: "good",
        observedQuantity: item.expectedQuantity, severity: "observation", note: "Synthetic test inventory", evidenceReference: "",
        verifier: "test.verifier", createdAt: "2026-12-09T09:00:00Z", status: "closed", route: item.owner, history: [],
      })),
      history: [
        { action: "observed", actor: "test.verifier", at: "2026-12-09T09:00:00Z", note: "Synthetic fixture" },
        { action: "reviewed", actor: "test.reviewer", at: "2026-12-09T09:30:00Z", note: "Synthetic fixture" },
        { action: "approved", actor: "test.approver", at: "2026-12-09T10:00:00Z", note: "Synthetic fixture" },
      ],
    };`);
replace("room-operations-preview.ts", `      verificationRound: {
        ...initialVerificationRound,
        rooms: [...initialVerificationRound.rooms],
        observations: initialVerificationRound.observations.map((item) => ({ ...item, history: [...item.history] })),
        history: [...initialVerificationRound.history],
      },
      housekeepingTasks: housekeeping.tasks,`, `      verificationRound: approved,
      housekeepingTasks: [...housekeeping.tasks, replacement],`);
console.log("Isolated synthetic approved inventory seeded; production sources unchanged.");
