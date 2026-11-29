export type ShareFormat = "story" | "square";
type Totals = { visited: number; total: number; cities: number };

export async function renderPassportShareCard(format: ShareFormat, totals: Totals): Promise<File> {
  const width = 1080;
  const height = format === "story" ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const brandFont = getComputedStyle(document.body).getPropertyValue("--font-timeburner").split(",")[0].trim() || "sans-serif";
  if (document.fonts) await document.fonts.load(`bold 46px ${brandFont}`).catch(() => []);
  const text = (value: string, y: number, size: number, color: string, font = "Arial, sans-serif") => {
    ctx.font = `bold ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(value, width / 2, y);
  };

  const offset = (height - 1080) / 2;
  ctx.fillStyle = "#f8f7f2";
  ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#9eb9ce";
  ctx.strokeRect(88, offset + 108, 904, 864);
  ctx.beginPath();
  ctx.moveTo(182, offset + 342);
  ctx.lineTo(898, offset + 342);
  ctx.moveTo(182, offset + 765);
  ctx.lineTo(898, offset + 765);
  ctx.stroke();

  text("CA-FE", offset + 217, 60, "#164775", brandFont);
  text("COFFEE PASSPORT", offset + 292, 35, "#183449");
  text(`${totals.visited} / ${totals.total}`, offset + 552, 136, "#183449");
  text("Specialty coffee spots explored", offset + 632, 36, "#183449");
  text(`${totals.cities} ${totals.cities === 1 ? "city" : "cities"} explored`, offset + 696, 34, "#164775");
  text("ca-fe.xyz", offset + 889, 34, "#164775", brandFont);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((image) => image ? resolve(image) : reject(new Error("PNG generation failed")), "image/png");
  });
  return new File([blob], `ca-fe-passport-${format}.png`, { type: "image/png" });
}
