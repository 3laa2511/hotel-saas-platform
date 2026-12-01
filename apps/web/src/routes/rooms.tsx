import { createFileRoute } from "@tanstack/react-router";

import { RoomInventoryPage } from "@/components/property/room-inventory-page";
import { moduleHead } from "@/config/head";

export const Route = createFileRoute("/rooms")({
  head: () => moduleHead("rooms"),
  component: RoomInventoryPage,
});
