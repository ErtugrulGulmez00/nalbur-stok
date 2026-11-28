export function tl(n: number | null | undefined) {
  const v = Number(n ?? 0);
  return v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";
}

export function num(n: number | null | undefined, digits = 2) {
  const v = Number(n ?? 0);
  return v.toLocaleString("tr-TR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function dt(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("tr-TR") + " " +
    date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

export function dOnly(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("tr-TR");
}
