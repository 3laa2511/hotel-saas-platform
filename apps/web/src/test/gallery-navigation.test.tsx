import { it, expect, vi } from "vitest";
import { render, fireEvent, screen, cleanup, within } from "@testing-library/react";
import { Gallery } from "@/components/customer/showcase";
it("keeps the selected image when an Arabic guest closes the enlarged gallery", () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise(() => {})),
  );
  try {
    const images = ["الفندق", "الغرفة"].map((caption) => ({ caption, id: crypto.randomUUID() }));
    const { container } = render(<Gallery images={images} ar />);
    const dialog = container.querySelector("dialog")!;
    dialog.showModal = () => dialog.setAttribute("open", "");
    dialog.close = () => dialog.removeAttribute("open");
    fireEvent.click(screen.getByRole("button", { name: /تكبير الصورة/ }));
    expect(dialog.open).toBe(true);
    fireEvent.click(within(dialog).getByText("التالية"));
    expect(dialog.querySelector("p")).toHaveTextContent("الغرفة");
    fireEvent.click(within(dialog).getByText("إغلاق"));
    expect(dialog.open).toBe(false);
    expect(container.querySelector("figcaption")).toHaveTextContent("الغرفة");
  } finally {
    cleanup();
    vi.unstubAllGlobals();
  }
});
