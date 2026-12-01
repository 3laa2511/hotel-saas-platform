import { ar } from "@/i18n/messages.ar";
import { en } from "@/i18n/messages.en";
import type { ModuleKey } from "@/types";

const SITE = en.app.name;

/** Page metadata is static, so titles carry both languages (Arabic first). */
export function pageHead(titleAr: string, titleEn: string, descriptionEn: string) {
  const title = `${titleAr} · ${titleEn} — ${SITE}`;
  return {
    meta: [
      { title },
      { name: "description", content: descriptionEn },
      { property: "og:title", content: title },
      { property: "og:description", content: descriptionEn },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

export function moduleHead(moduleKey: ModuleKey) {
  return pageHead(
    ar.nav.modules[moduleKey],
    en.nav.modules[moduleKey],
    en.nav.moduleSummaries[moduleKey],
  );
}