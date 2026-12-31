// Normalize display searches only. Keep original identifiers and permissions intact.
export function searchKey(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) % 16))
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ـ|[\u064B-\u065F]/g, "")
    .trim()
    .replace(/\s+/g, " ");
}
const synonyms: Record<string, string> = {
  desk: "الحجز حجز الغرف تسكين وصول مغادرة reception rooms reservations checkout",
  operations: "النظافة الصيانة التدبير خدمات النزلاء housekeeping maintenance",
  finance: "دفعات المدفوعات الصندوق الإيرادات مصروفات رواتب payments cashier payroll",
  team: "الموظفين موظف حسابات الموظفين العمال المدير صلاحيات users employees staff",
  inbox: "بلاغات شكاوى طلبات tickets complaints",
  supply: "المخزون الموردين الشراء مستودع inventory suppliers",
  directory: "إضافة فندق إنشاء شركة الشركات الفنادق hotel company",
  "/reports": "تقارير تقارير التشغيل إحصائيات reports analytics",
  "/finance": "السجل المالي دفتر الحسابات payroll ledger accounts",
  "/cashier-shift": "وردية الصندوق الوردية اليومية cashier shifts",
  "/folios": "كشف حساب النزيل فاتورة folio guest account invoice",
};
export function workspaceMatches(id: string, label: string, query: string) {
  const text = searchKey(label + " " + (synonyms[id] ?? ""));
  return searchKey(query)
    .split(" ")
    .every((word) => text.includes(word));
}
export function validWebStay({
  arrival,
  departure,
  adults,
  children,
}: {
  arrival: string;
  departure: string;
  adults: number;
  children: number;
}) {
  const nights = (Date.parse(departure) - Date.parse(arrival)) / 86400000;
  return (
    Number.isInteger(nights) &&
    nights >= 1 &&
    nights <= 14 &&
    Number.isInteger(adults) &&
    Number.isInteger(children) &&
    adults >= 1 &&
    children >= 0 &&
    adults + children <= 30
  );
}
