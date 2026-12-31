import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import {
  HotelDeskNavigation,
  HotelDeskPageHeader,
} from "@/components/property/hotel-desk-navigation";
import { deskCatalog } from "@/lib/room-desk";
const data = deskCatalog.parse({
  today: "2026-12-31",
  currency: "EGP",
  manage: true,
  pricing: true,
  buildings: [],
  types: [],
  rooms: [],
  rates: [],
  reservations: [],
});
const labels = [
  "إعداد الفندق",
  "الغرف والإتاحة",
  "الأسعار",
  "حجز جديد",
  "الحجوزات",
  "طلبات الموقع (0)",
  "الاستقبال",
  "مركز الإقامات",
  "خدمة النزلاء والعهد",
  "تسجيل التحصيل",
];
it("shows the ten scoped workspaces in grouped navigation with one selected section", () => {
  const onSelect = vi.fn();
  render(
    <HotelDeskNavigation
      data={data}
      ar
      label="التنقل"
      selected="setup"
      disabled={false}
      onSelect={onSelect}
    />,
  );
  const nav = screen.getByRole("navigation", { name: "التنقل" });
  expect(within(nav).getAllByRole("button")).toHaveLength(10);
  expect(within(nav).getByRole("button", { name: "إعداد الفندق" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  for (const title of labels) fireEvent.click(within(nav).getByRole("button", { name: title }));
  expect(onSelect.mock.calls.map((c) => c[0])).toEqual([
    "setup",
    "rooms",
    "rates",
    "book",
    "list",
    "online",
    "desk",
    "center",
    "service",
    "payments",
  ]);
});
it("keeps hotel setup and rates inaccessible to navigation when permissions are missing", () => {
  render(
    <HotelDeskNavigation
      data={{ ...data, manage: false, pricing: false }}
      ar={false}
      label="Workspaces"
      selected="book"
      disabled={false}
      onSelect={vi.fn()}
    />,
  );
  expect(screen.queryByRole("button", { name: "Hotel setup" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Rates" })).not.toBeInTheDocument();
  expect(screen.getAllByRole("button")).toHaveLength(8);
});
it("describes each active section and reports only actual catalog counts", () => {
  const { rerender } = render(<HotelDeskPageHeader selected="online" ar data={data} />);
  expect(screen.getByRole("heading", { name: "طلبات الموقع" })).toBeVisible();
  expect(screen.getByText("0", { exact: true })).toBeVisible();
  rerender(<HotelDeskPageHeader selected="payments" ar={false} data={data} />);
  expect(screen.getByRole("heading", { name: "Record payment" })).toBeVisible();
  expect(screen.queryByText("0", { exact: true })).not.toBeInTheDocument();
});

it("offers a grouped compact section picker with the same navigation and permission rules", () => {
  const onSelect = vi.fn();
  render(
    <HotelDeskNavigation
      data={{ ...data, manage: false, pricing: false }}
      ar
      selected="rooms"
      label="التنقل"
      disabled={false}
      onSelect={onSelect}
    />,
  );
  const picker = screen.getByRole("combobox", { name: "اختيار القسم" });
  expect(picker).toHaveValue("rooms");
  expect(within(picker).queryByRole("option", { name: "الأسعار" })).not.toBeInTheDocument();
  expect(within(picker).queryByRole("option", { name: "إعداد الفندق" })).not.toBeInTheDocument();
  fireEvent.change(picker, { target: { value: "center" } });
  expect(onSelect).toHaveBeenCalledWith("center");
});
