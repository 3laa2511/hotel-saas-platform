import { expect, it } from "vitest";
import write from "write-excel-file/node";
import read, { readSheetNames } from "read-excel-file/node";
import { workbookRowsToCsv } from "@/lib/hotel-workspace";
it("round trips a genuine XLSX file, preserving leading zeros", async () => {
  const workbook = await write(
    [
      ["building", "floor", "room", "type"].map((value) => ({ value, type: String })),
      ["Main", "G", "001", "Suite"].map((value) => ({ value, type: String, format: "@" })),
    ],
    { sheet: "Units", buffer: true },
  );
  expect(await readSheetNames(workbook)).toEqual(["Units"]);
  expect(workbookRowsToCsv(await read(workbook))).toContain('"001"');
});
