import type { ClipboardEvent } from "react";

// Keep the one-time credential out of URLs, logs and persistent storage.
export function parseInvitation(text: string) {
  const pair = /^([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})\s+([\da-f]{64})$/i.exec(text.trim());
  return pair ? { id: pair[1]!.toLowerCase(), secret: pair[2]!.toLowerCase() } : null;
}
export function pasteInvitation(event: ClipboardEvent<HTMLInputElement>) {
  const pair = parseInvitation(event.clipboardData.getData("text/plain"));
  const fields = event.currentTarget.form?.elements;
  const id = fields?.namedItem("reservationId"),
    secret = fields?.namedItem("secret");
  if (!pair || !(id instanceof HTMLInputElement) || !(secret instanceof HTMLInputElement)) return;
  event.preventDefault();
  id.value = pair.id;
  secret.value = pair.secret;
}
