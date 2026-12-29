// Audit direct text on opaque solid backgrounds. Gradients and imagery require visual review.
export async function contrast(page, label) {
  const result = await page.evaluate(() => {
    const root = document.documentElement,
      original = root.classList.contains("dark");
    const style = document.createElement("style");
    style.textContent = "*{transition:none!important;animation:none!important}";
    document.head.append(style);
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d", { willReadFrequently: true });
    const cache = new Map();
    function luminance(color) {
      if (cache.has(color)) return cache.get(color);
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const bytes = ctx.getImageData(0, 0, 1, 1).data;
      if (bytes[3] !== 255) return null;
      const [r, g, b] = Array.from(bytes, (v) => v / 255).map((v) =>
        v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
      );
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      cache.set(color, l);
      return l;
    }
    const issues = [],
      checked = [0, 0];
    let empty = null;
    try {
      for (const dark of [false, true]) {
        root.classList.toggle("dark", dark);
        for (const el of document.body.querySelectorAll("*")) {
          if (
            !el.getClientRects().length ||
            !Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()) ||
            el.closest("[disabled],.sr-only,script,style,svg")
          )
            continue;
          const s = getComputedStyle(el);
          if (s.visibility !== "visible") continue;
          const fg = luminance(s.color);
          if (fg === null) continue;
          let bg = null;
          for (let parent = el; parent; parent = parent.parentElement) {
            const p = getComputedStyle(parent);
            if (p.opacity !== "1" || p.backgroundImage !== "none") break;
            if (p.backgroundColor === "rgba(0, 0, 0, 0)") continue;
            bg = luminance(p.backgroundColor);
            break;
          }
          if (bg === null) continue;
          checked[Number(dark)]++;
          const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
          if (dark && el.matches(".stay-empty p")) empty = ratio;
          const large = parseFloat(s.fontSize) >= (Number(s.fontWeight) >= 700 ? 18.67 : 24);
          if (ratio < (large ? 3 : 4.5))
            issues.push([
              dark ? "dark" : "light",
              el.tagName,
              el.className.slice(0, 65),
              ratio.toFixed(2),
            ]);
        }
      }
    } finally {
      root.classList.toggle("dark", original);
      style.remove();
    }
    return { issues, checked, empty };
  });
  console.log("CONTRAST", label, JSON.stringify(result));
  if (result.empty !== null && result.empty < 4.5)
    throw Error("Guest empty state contrast regression");
}
