import { createContext, useContext, useState } from "react";
// Memory only. Never store the bearer in navigation, cookies or local storage.
export const GuestSession = createContext<[string | null, (value: string | null) => void] | null>(
  null,
);
export function useGuestSession() {
  const local = useState<string | null>(null);
  return useContext(GuestSession) ?? local;
}
