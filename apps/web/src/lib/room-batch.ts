// Preserve leading zeroes and allow Arabic comma-separated room identifiers.
export function roomCodes(raw: string) {
  const codes = raw
    .split(/[,،\n]/u)
    .map((value) => value.trim().toUpperCase())
    .filter(Boolean);
  if (
    !codes.length ||
    codes.length > 100 ||
    codes.some((value) => value.length > 32) ||
    new Set(codes).size !== codes.length
  )
    return null;
  return codes;
}

// Use an explicit range tool so existing room identifiers such as "101-103" stay literal.
export function roomRange(first: string, last: string) {
  const numbers = [first, last].map((v) =>
    v.trim().replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) % 16)),
  );
  const [a = "", b = ""] = numbers;
  if (
    !/^\d{1,8}$/.test(a) ||
    !/^\d{1,8}$/.test(b) ||
    Number(b) < Number(a) ||
    Number(b) - Number(a) >= 100
  )
    return null;
  return Array.from({ length: Number(b) - Number(a) + 1 }, (_, i) =>
    String(Number(a) + i).padStart(a.length, "0"),
  );
}
