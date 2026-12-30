// New distribution uses explicit numeric ranges, preserving literal hyphenated identifiers.
export function normalizeRoomCode(value: string) {
  return value
    .trim()
    .replace(/[٠-٩۰-۹]/gu, (digit) => String(digit.charCodeAt(0) % 16))
    .toUpperCase();
}

export function distributionCodes(raw: string): string[] | null {
  const result: string[] = [];
  const tokens = raw
    .replace(/(^|[\s,،/;؛])و(?=[\sA-Za-z0-9٠-٩۰-۹])/gu, "$1")
    .split(/[\s,،/;؛]+/u)
    .filter(Boolean)
    .map(normalizeRoomCode);
  for (const token of tokens) {
    const range = /^(\d{1,8})-(\d{1,8})$/.exec(token);
    if (range) {
      const first = range[1]!,
        last = range[2]!;
      const start = Number(first),
        end = Number(last);
      if (end < start || end - start >= 100) return null;
      for (let n = start; n <= end; n++) result.push(String(n).padStart(first.length, "0"));
    } else {
      if (
        token.length > 32 ||
        Array.from(token).some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)
      )
        return null;
      result.push(token);
    }
    if (result.length > 100) return null;
  }
  return result.length && new Set(result).size === result.length ? result : null;
}

export type UnitKind = "room" | "suite" | "apartment" | "chalet";
export type DistributionGroup = {
  typeId: string;
  codes: string[];
  capacity: number;
  beds: number;
  kind: UnitKind;
  wing: string;
  amenities: string;
};
export type DistributionDraft = Omit<DistributionGroup, "codes"> & { raw: string };
export function prepareDistribution(drafts: DistributionDraft[], existing: string[]) {
  const used = new Set(existing.map(normalizeRoomCode));
  const groups: DistributionGroup[] = [];
  const invalid: string[] = [];
  const duplicates: string[] = [];
  let total = 0;
  for (const { raw, ...details } of drafts) {
    if (!raw.trim()) continue;
    const codes = distributionCodes(raw);
    if (
      !codes ||
      !Number.isInteger(details.capacity) ||
      details.capacity < 1 ||
      details.capacity > 30 ||
      !Number.isInteger(details.beds) ||
      details.beds < 1 ||
      details.beds > 30
    ) {
      invalid.push(details.typeId);
      continue;
    }
    for (const code of codes) {
      if (used.has(code)) duplicates.push(code);
      used.add(code);
    }
    total += codes.length;
    groups.push({ ...details, codes });
  }
  return {
    groups,
    invalid,
    duplicates,
    total,
    valid: total > 0 && total <= 100 && !invalid.length && !duplicates.length,
  };
}

export const unitPresets = [
  ["غرفة مفردة", "Single", 1],
  ["غرفة مزدوجة", "Double", 2],
  ["غرفة بسريرين", "Twin", 2],
  ["غرفة ثلاثية", "Triple", 3],
  ["غرفة رباعية", "Quadruple", 4],
  ["غرفة وصالة", "One bedroom apartment", 2],
  ["غرفتان وصالة", "Two bedroom apartment", 4],
  ["ثلاث غرف وصالة", "Three bedroom apartment", 6],
  ["أربع غرف وصالة", "Four bedroom apartment", 8],
  ["استوديو", "Studio", 2],
  ["جناح جونيور", "Junior suite", 2],
  ["جناح تنفيذي", "Executive suite", 2],
  ["جناح فندقي", "Hotel suite", 4],
  ["غرفة VIP", "VIP room", 2],
  ["شقة فندقية", "Serviced apartment", 4],
  ["فيلا", "Villa", 6],
] as const;

// Floor-level import, with exact type names; CSV quotes and Excel tab-separated paste.
export function importFloorRows(raw: string, types: { id: string; name: string }[]) {
  const errors: number[] = [];
  const groups: Record<string, string[]> = {};
  const text = raw.replace(/^\uFEFF/u, "").trim();
  if (!text || text.length > 32000) return { groups, errors: [1] };
  const lines = text.split(/\r?\n/u);
  const separator = lines[0]?.includes("\t") ? "\t" : ",";
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    const cells: string[] = [];
    let cell = "",
      quoted = false,
      closed = false,
      bad = false;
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
      } else if (c === separator) {
        cells.push(cell.trim());
        cell = "";
        closed = false;
      } else if (c === '"' && !cell && !closed) quoted = true;
      else if (closed || c === '"') bad = true;
      else cell += c;
    }
    cells.push(cell.trim());
    if (
      index === 0 &&
      ["room", "رقم الوحدة"].includes(cells[0]?.toLowerCase() ?? "") &&
      ["type", "نوع الوحدة"].includes(cells[1]?.toLowerCase() ?? "")
    )
      continue;
    const [code, name] = cells;
    const matches = types.filter(
      (type) => type.name.trim().toLocaleLowerCase() === name?.toLocaleLowerCase(),
    );
    const parsed = distributionCodes(code ?? "");
    if (
      bad ||
      quoted ||
      cells.length !== 2 ||
      matches.length !== 1 ||
      !parsed ||
      parsed.length !== 1
    ) {
      errors.push(index + 1);
      continue;
    }
    (groups[matches[0]!.id] ??= []).push(parsed[0]!);
  }
  if (!Object.keys(groups).length && !errors.length) errors.push(1);
  return { groups, errors };
}
