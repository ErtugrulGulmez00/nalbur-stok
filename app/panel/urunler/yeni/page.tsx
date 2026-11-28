import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NewProductPage() {
  const s = await requireSession();
  const [categories, shelves] = await Promise.all([
    prisma.category.findMany({ where: { tenantId: s.tenantId }, orderBy: { name: "asc" } }),
    prisma.shelf.findMany({ where: { tenantId: s.tenantId }, orderBy: [{ area: "asc" }, { code: "asc" }] }),
  ]);

  async function save(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const code = String(formData.get("code") || "").trim();
    const name = String(formData.get("name") || "").trim();
    const categoryId = String(formData.get("categoryId") || "") || null;
    const shelfId = String(formData.get("shelfId") || "") || null;
    const newCategory = String(formData.get("newCategory") || "").trim();
    const unit = String(formData.get("unit") || "adet");
    const purchasePrice = Number(formData.get("purchasePrice") || 0);
    const salePrice = Number(formData.get("salePrice") || 0);
    const stock = Number(formData.get("stock") || 0);
    const minStock = Number(formData.get("minStock") || 0);
    const vatRate = Number(formData.get("vatRate") || 20);

    if (!code || !name) redirect("/panel/urunler/yeni?e=1");

    let finalCatId = categoryId;
    if (newCategory) {
      const c = await prisma.category.create({
        data: { tenantId: ss.tenantId, name: newCategory },
      });
      finalCatId = c.id;
    }

    await prisma.product.create({
      data: {
        tenantId: ss.tenantId,
        code, name, unit, purchasePrice, salePrice, stock, minStock, vatRate,
        categoryId: finalCatId,
        shelfId,
      },
    });
    redirect("/panel/urunler");
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Yeni Ürün</div>
          <div className="page-sub"><Link href="/panel/urunler" style={{ color: "var(--fg-mute)" }}>← Ürünlere dön</Link></div>
        </div>
      </div>

      <form action={save} className="card" style={{ padding: 20, maxWidth: 680 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label className="label">Kısa Kod *</label>
            <input name="code" required className="inp" placeholder="V440" />
          </div>
          <div>
            <label className="label">Ürün Adı *</label>
            <input name="name" required className="inp" placeholder="Vida 4x40 Kendinden Delmeli" />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label className="label">Kategori</label>
            <select name="categoryId" className="inp">
              <option value="">— Seçim yok —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Yeni kategori</label>
            <input name="newCategory" className="inp" placeholder="opsiyonel" />
          </div>
          <div>
            <label className="label">Raf</label>
            <select name="shelfId" className="inp">
              <option value="">— Seçim yok —</option>
              {shelves.map((sh) => (
                <option key={sh.id} value={sh.id}>
                  {sh.code}{sh.name ? ` — ${sh.name}` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label className="label">Birim</label>
            <select name="unit" className="inp" defaultValue="adet">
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
            <input name="vatRate" type="number" defaultValue={20} min={0} max={100} className="inp" />
          </div>
          <div></div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label className="label">Alış Fiyatı (₺)</label>
            <input name="purchasePrice" type="number" step="0.01" defaultValue={0} className="inp" />
          </div>
          <div>
            <label className="label">Satış Fiyatı (₺)</label>
            <input name="salePrice" type="number" step="0.01" defaultValue={0} className="inp" />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
          <div>
            <label className="label">Mevcut Stok</label>
            <input name="stock" type="number" step="0.01" defaultValue={0} className="inp" />
          </div>
          <div>
            <label className="label">Kritik Stok Seviyesi</label>
            <input name="minStock" type="number" step="0.01" defaultValue={0} className="inp" />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button type="submit" className="btn btn-primary">Kaydet</button>
          <Link href="/panel/urunler" className="btn">İptal</Link>
        </div>
      </form>
    </div>
  );
}
