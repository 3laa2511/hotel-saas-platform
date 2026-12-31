import { createFileRoute } from "@tanstack/react-router";
import { PlatformHome } from "@/components/marketing/platform-home";
import marketingCss from "@/components/marketing/platform-home.css?url";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HospitalityOS | منصة إدارة الفنادق والضيافة المتكاملة" },
      {
        name: "description",
        content:
          "منصة إدارة الفنادق: إعداد الغرف والحجوزات والاستقبال والنظافة والصيانة وخدمات النزلاء والمالية. Integrated hotel operations, reservations, guest experience and finance.",
      },
      { property: "og:title", content: "HospitalityOS | Integrated hospitality management" },
      {
        property: "og:description",
        content:
          "Connect property setup, reservations, front desk, guest experience and finance in one hotel operations platform.",
      },
      { property: "og:type", content: "website" },
      {
        property: "og:image",
        content: "https://hotel-saas-web-vert.vercel.app/hospitality-lobby.webp",
      },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "stylesheet", href: marketingCss }],
  }),
  component: PlatformHome,
});
