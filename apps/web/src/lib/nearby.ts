import { z } from "zod";
export const zoneSchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  km: z.number().min(1).max(150),
});
export type Zone = z.infer<typeof zoneSchema>;
export type HotelArea = {
  propertyId: string;
  companyId: string;
  name: string;
  zones: Zone[];
  deals: { id: string; title: string; ends: string }[];
};
export function nearby(
  hotels: HotelArea[],
  position: Pick<GeolocationCoordinates, "latitude" | "longitude" | "accuracy">,
  saved: string[],
  now: number,
) {
  const { latitude, longitude, accuracy } = position;
  if (
    ![latitude, longitude, accuracy].every(Number.isFinite) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    accuracy < 0 ||
    accuracy > 5000
  )
    return;
  const rad = Math.PI / 180;
  return hotels
    .flatMap((h) => {
      const deal = h.deals.find((d) => Date.parse(d.ends) > now);
      if (!deal) return [];
      return h.zones.flatMap((z) => {
        const a =
          Math.sin(((latitude - z.lat) * rad) / 2) ** 2 +
          Math.cos(latitude * rad) *
            Math.cos(z.lat * rad) *
            Math.sin(((longitude - z.lng) * rad) / 2) ** 2;
        const km = 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
        // Require the accuracy circle to fit inside the advertised area.
        return km + accuracy / 1000 <= z.km
          ? [{ hotel: h, deal, area: z.name, km, favorite: saved.includes(h.propertyId) }]
          : [];
      });
    })
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.km - b.km)[0];
}
