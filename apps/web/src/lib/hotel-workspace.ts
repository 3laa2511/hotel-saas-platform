import type { DeskCatalog } from "./room-desk";
import { normalizeRoomCode, distributionCodes, type UnitKind } from "./smart-hotel-builder";
export type HotelImportRow = {
  buildingId: string;
  floor: string;
  typeId: string;
  code: string;
  capacity: number;
  beds: number;
  kind: UnitKind;
  wing: string;
  amenities: string;
};
export type HotelImport = {
  items: HotelImportRow[];
  errors: {
    row: number;
    reason: "columns" | "location" | "type" | "code" | "duplicate" | "capacity" | "limit";
  }[];
};
export const hotelImportHeaders = [
  "building",
  "floor",
  "room",
  "type",
  "capacity",
  "beds",
  "kind",
  "wing",
  "amenities",
];
const arabicHeaders = [
  "المبنى",
  "الدور",
  "رقم الوحدة",
  "نوع الوحدة",
  "السعة",
  "الأسرة",
  "الفئة",
  "الجناح",
  "التجهيزات",
];
function cells(line: string, sep: string): string[] | null {
  const out: string[] = [];
  let cell = "",
    quoted = false,
    closed = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
        closed = true;
      } else cell += c;
    } else if (c === sep) {
      out.push(cell.trim());
      cell = "";
      closed = false;
    } else if (c === '"' && !cell && !closed) quoted = true;
    else if (closed || c === '"') return null;
    else cell += c;
  }
  return quoted ? null : [...out, cell.trim()];
}
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export function importHotelRows(
  raw: string,
  data: Pick<DeskCatalog, "buildings" | "types" | "rooms">,
): HotelImport {
  const items: HotelImportRow[] = [],
    errors: HotelImport["errors"] = [];
  if (!raw.trim() || raw.length > 64000) return { items, errors: [{ row: 1, reason: "limit" }] };
  const lines = raw
    .replace(/^\uFEFF/u, "")
    .trim()
    .split(/\r?\n/u);
  const separator = lines[0]?.includes("\t") ? "\t" : ",";
  const header = cells(lines[0]!, separator);
  const mapped = header?.map((x) =>
    hotelImportHeaders.findIndex((h, i) => same(h, x) || same(arabicHeaders[i]!, x)),
  );
  if (
    !mapped ||
    new Set(mapped).size !== mapped.length ||
    mapped.includes(-1) ||
    ![0, 1, 2, 3].every((i) => mapped.includes(i))
  )
    return { items, errors: [{ row: 1, reason: "columns" }] };
  const seen = new Set(data.rooms.map((r) => normalizeRoomCode(r.code)));
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]!.trim()) continue;
    const row = i + 1,
      values = cells(lines[i]!, separator);
    if (!values || values.length !== mapped.length) {
      errors.push({ row, reason: "columns" });
      continue;
    }
    const col = (i: number) => values[mapped.indexOf(i)] ?? "";
    const buildings = data.buildings.filter((b) => same(b.name, col(0)));
    const floor = buildings[0]?.floors.find((f) => f === col(1));
    const types = data.types.filter(
      (t) =>
        same(t.name, col(3)) ||
        (t.profile && (same(t.profile.nameAr, col(3)) || same(t.profile.nameEn, col(3)))),
    );
    if (buildings.length !== 1 || !floor) {
      errors.push({ row, reason: "location" });
      continue;
    }
    if (types.length !== 1) {
      errors.push({ row, reason: "type" });
      continue;
    }
    const code = normalizeRoomCode(col(2));
    if (distributionCodes(code)?.length !== 1 || distributionCodes(code)?.[0] !== code) {
      errors.push({ row, reason: "code" });
      continue;
    }
    if (seen.has(code)) {
      errors.push({ row, reason: "duplicate" });
      continue;
    }
    const type = types[0]!,
      capacity = col(4) ? Number(normalizeRoomCode(col(4))) : type.capacity,
      beds = col(5)
        ? Number(normalizeRoomCode(col(5)))
        : (type.profile?.bedLayout.reduce((n, b) => n + b.count, 0) ?? 1),
      kind = col(6) || type.profile?.kind || "room";
    if (
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      capacity > type.capacity ||
      !Number.isInteger(beds) ||
      beds < 1 ||
      beds > 30 ||
      !["room", "suite", "apartment", "chalet"].includes(kind) ||
      col(7).length > 64 ||
      col(8).length > 500
    ) {
      errors.push({ row, reason: "capacity" });
      continue;
    }
    seen.add(code);
    items.push({
      buildingId: buildings[0]!.id,
      floor,
      typeId: type.id,
      code,
      capacity,
      beds,
      kind: kind as UnitKind,
      wing: col(7),
      amenities: col(8) || type.profile?.amenities || "",
    });
  }
  if (
    items.length < 1 ||
    items.length > 100 ||
    new TextEncoder().encode(JSON.stringify(items)).length > 14500
  )
    errors.push({ row: 1, reason: "limit" });
  return { items, errors };
}

// Identifiers must be text in an XLSX workbook: Excel may already have discarded
// leading zeroes in numeric cells, so do not silently guess their original form.
export function workbookRowsToCsv(rows: unknown[][]): string {
  if (!rows.length || rows.length > 101) throw Error("row limit");
  const header = rows[0]!;
  const room = header.findIndex(
    (value) => typeof value === "string" && (same(value, "room") || same(value, "رقم الوحدة")),
  );
  if (room < 0 || header.length > hotelImportHeaders.length) throw Error("columns");
  return rows
    .map((row, i) => {
      if (row.slice(header.length).some((x) => x !== null && x !== undefined && x !== ""))
        throw Error("columns");
      if (
        i > 0 &&
        row[room] !== null &&
        row[room] !== undefined &&
        row[room] !== "" &&
        typeof row[room] !== "string"
      )
        throw Error("room text");
      return Array.from({ length: header.length }, (_, j) => {
        const value = row[j];
        if (value === null || value === undefined) return "";
        if (typeof value !== "string" && typeof value !== "number") throw Error("cell type");
        const text = String(value);
        if (/[\r\n]/u.test(text)) throw Error("multiline");
        return '"' + text.replaceAll('"', '""') + '"';
      }).join(",");
    })
    .join("\n");
}
