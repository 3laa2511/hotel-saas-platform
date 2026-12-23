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
