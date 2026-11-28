import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSession();
  const { id } = await params;
  const p = await prisma.product.findFirst({
    where: { id, tenantId: s.tenantId },
  });
  if (!p) notFound();

  const [categories, shelves] = await Promise.all([
    prisma.category.findMany({ where: { tenantId: s.tenantId }, orderBy: { name: "asc" } }),
    prisma.shelf.findMany({ where: { tenantId: s.tenantId }, orderBy: [{ area: "asc" }, { code: "asc" }] }),
  ]);

  async function update(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const data = {
      code: String(formData.get("code") || "").trim(),
      name: String(formData.get("name") || "").trim(),
      categoryId: String(formData.get("categoryId") || "") || null,
      shelfId: String(formData.get("shelfId") || "") || null,
      unit: String(formData.get("unit") || "adet"),
      purchasePrice: Number(formData.get("purchasePrice") || 0),
      salePrice: Number(formData.get("salePrice") || 0),
      stock: Number(formData.get("stock") || 0),
      minStock: Number(formData.get("minStock") || 0),
      vatRate: Number(formData.get("vatRate") || 20),
    };
    await prisma.product.updateMany({
      where: { id, tenantId: ss.tenantId },
      data,
    });
    redirect("/panel/urunler");
  }

  async function del() {
    "use server";
    const ss = await requireSession();
    await prisma.product.deleteMany({ where: { id, tenantId: ss.tenantId } });
    redirect("/panel/urunler");
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Ürün Düzenle</div>
          <div className="page-sub"><Link href="/panel/urunler" style={{ color: "var(--fg-mute)" }}>← Ürünlere dön</Link></div>
        </div>
      </div>

      <form action={update} className="card" style={{ padding: 20, maxWidth: 680 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label className="label">Kısa Kod</label>
            <input name="code" required defaultValue={p.code} className="inp" />
          </div>
          <div>
            <label className="label">Ürün Adı</label>
            <input name="name" required defaultValue={p.name} className="inp" />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label className="label">Kategori</label>
            <select name="categoryId" defaultValue={p.categoryId ?? ""} className="inp">
              <option value="">— Seçim yok —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Raf</label>
            <select name="shelfId" defaultValue={p.shelfId ?? ""} className="inp">
              <option value="">— Seçim yok —</option>
              {shelves.map((sh) => (
                <option key={sh.id} value={sh.id}>
                  {sh.code}{sh.name ? ` — ${sh.name}` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label className="label">Birim</label>
            <select name="unit" defaultValue={p.unit} className="inp">
              <option value="adet">Adet</option>
              <option value="kg">Kilogram</option>
              <option value="metre">Metre</option>
              <option value="paket">Paket</option>
              <option value="kutu">Kutu</option>
              <option value="litre">Litre</option>
            </select>
          </div>
          <div>
            <label className="label">KDV %</label>
            <input name="vatRate" type="number" defaultValue={p.vatRate} min={0} max={100} className="inp" />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label className="label">Alış Fiyatı (₺)</label>
            <input name="purchasePrice" type="number" step="0.01" defaultValue={p.purchasePrice} className="inp" />
          </div>
          <div>
            <label className="label">Satış Fiyatı (₺)</label>
            <input name="salePrice" type="number" step="0.01" defaultValue={p.salePrice} className="inp" />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
          <div>
            <label className="label">Mevcut Stok</label>
            <input name="stock" type="number" step="0.01" defaultValue={p.stock} className="inp" />
          </div>
          <div>
            <label className="label">Kritik Stok</label>
            <input name="minStock" type="number" step="0.01" defaultValue={p.minStock} className="inp" />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="submit" className="btn btn-primary">Güncelle</button>
            <Link href="/panel/urunler" className="btn">İptal</Link>
          </div>
        </div>
      </form>

      <form action={del} style={{ marginTop: 14, maxWidth: 680 }}>
        <button type="submit" className="btn btn-danger">Ürünü Sil</button>
      </form>
    </div>
  );
}
