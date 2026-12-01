import type { AppNotification } from "@/types";

/** SAMPLE DATA. Invented notifications for the top-bar preview. */
export const demoNotifications: AppNotification[] = [
  {
    id: "nt-1",
    title: { ar: "مهمة صيانة متأخرة", en: "Maintenance task overdue" },
    body: { ar: "الغرفة 0516 — تسريب مياه في الحمّام", en: "Room 0516 — water leak in bathroom" },
    time: "10:42",
    tone: "danger",
    unread: true,
  },
  {
    id: "nt-2",
    title: { ar: "طلب وصول مبكّر", en: "Early arrival request" },
    body: { ar: "الغرفة 0305 — الوصول المتوقع 14:30", en: "Room 0305 — expected at 14:30" },
    time: "09:15",
    tone: "warning",
    unread: true,
  },
  {
    id: "nt-3",
    title: { ar: "اكتمل فحص الطابق السادس", en: "Floor 6 inspection completed" },
    body: { ar: "12 غرفة جاهزة للبيع", en: "12 rooms ready to sell" },
    time: "08:50",
    tone: "info",
    unread: false,
  },
];