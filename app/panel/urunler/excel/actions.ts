"use server";

import * as XLSX from "xlsx";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type ImportResult = {
  added: number;
  updated: number;
  skipped: number;
  errors: string[];
};

type Row = {
  kod?: string | number;
  ad?: string;
  kategori?: string;
  birim?: string;
  alis?: string | number;
  satis?: string | number;
  stok?: string | number;
  min_stok?: string | number;
  kdv?: string | number;
};

function toNum(v: unknown): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function toStr(v: unknown): string {
  return String(v ?? "").trim();
}

export async function importProducts(formData: FormData): Promise<ImportResult> {
  const s = await requireSession();
  const file = formData.get("file") as File | null;
  if (!file) return { added: 0, updated: 0, skipped: 0, errors: ["Dosya seçilmedi"] };

  const buf = Buffer.from(await file.arrayBuffer());
  const wb = XLSX.read(buf, { type: "buffer" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

  const rows: Row[] = raw.map((r) => {
    const o: Row = {};
    for (const [key, val] of Object.entries(r)) {
      const k = key.toLocaleLowerCase("tr").trim();
      if (["kod", "kısa kod", "kisa kod", "code"].includes(k)) o.kod = val as string;
      else if (["ad", "ürün", "urun", "ad / ürün adı", "ürün adı", "name"].includes(k)) o.ad = toStr(val);
      else if (["kategori", "category"].includes(k)) o.kategori = toStr(val);
      else if (["birim", "unit"].includes(k)) o.birim = toStr(val);
      else if (["alış", "alis", "alış fiyatı", "alis fiyati", "purchase"].includes(k)) o.alis = val as number;
      else if (["satış", "satis", "satış fiyatı", "fiyat", "satis fiyati", "sale"].includes(k)) o.satis = val as number;
      else if (["stok", "miktar", "stock"].includes(k)) o.stok = val as number;
      else if (["min stok", "min_stok", "kritik stok", "min"].includes(k)) o.min_stok = val as number;
      else if (["kdv", "kdv %", "vat"].includes(k)) o.kdv = val as number;
    }
    return o;
  });

  const categories = await prisma.category.findMany({ where: { tenantId: s.tenantId } });
  const catMap = new Map(categories.map((c) => [c.name.toLocaleLowerCase("tr"), c.id]));

  const result: ImportResult = { added: 0, updated: 0, skipped: 0, errors: [] };

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const code = toStr(r.kod);
    const name = toStr(r.ad);
    if (!code || !name) {
      result.skipped++;
      continue;
    }

    let categoryId: string | null = null;
    const catName = toStr(r.kategori);
    if (catName) {
      const key = catName.toLocaleLowerCase("tr");
      categoryId = catMap.get(key) ?? null;
      if (!categoryId) {
        const c = await prisma.category.create({ data: { tenantId: s.tenantId, name: catName } });
        categoryId = c.id;
        catMap.set(key, c.id);
      }
    }

    const data = {
      tenantId: s.tenantId,
      code,
      name,
      categoryId,
      unit: toStr(r.birim) || "adet",
      purchasePrice: toNum(r.alis),
      salePrice: toNum(r.satis),
      stock: toNum(r.stok),
      minStock: toNum(r.min_stok),
      vatRate: Math.max(0, Math.min(100, toNum(r.kdv) || 20)),
    };

    try {
      const existing = await prisma.product.findUnique({
        where: { tenantId_code: { tenantId: s.tenantId, code } },
      });
      if (existing) {
        await prisma.product.update({ where: { id: existing.id }, data });
        result.updated++;
      } else {
        await prisma.product.create({ data });
        result.added++;
      }
    } catch (e: unknown) {
      result.errors.push(`Satır ${i + 2}: ${e instanceof Error ? e.message : "hata"}`);
      result.skipped++;
    }
  }

  return result;
}

export async function exportProducts(): Promise<{ filename: string; base64: string }> {
  const s = await requireSession();
  const products = await prisma.product.findMany({
    where: { tenantId: s.tenantId },
    include: { category: true },
    orderBy: { name: "asc" },
  });

  const rows = products.map((p) => ({
    Kod: p.code,
    Ürün: p.name,
    Kategori: p.category?.name ?? "",
    Birim: p.unit,
    "Alış Fiyatı": p.purchasePrice,
    "Satış Fiyatı": p.salePrice,
    Stok: p.stock,
    "Min Stok": p.minStock,
    "KDV %": p.vatRate,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [{ wch: 12 }, { wch: 40 }, { wch: 20 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 8 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Ürünler");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  const base64 = buf.toString("base64");
  const today = new Date().toISOString().slice(0, 10);
  return { filename: `urunler_${today}.xlsx`, base64 };
}
