import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl, num } from "@/lib/fmt";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string }>;
}) {
  const s = await requireSession();
  const { q, cat } = await searchParams;

  const where: {
    tenantId: string;
    OR?: Array<{ name?: { contains: string }; code?: { contains: string } }>;
    categoryId?: string;
  } = { tenantId: s.tenantId };
  if (q) {
    where.OR = [{ name: { contains: q } }, { code: { contains: q } }];
  }
  if (cat) where.categoryId = cat;

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true, shelf: true },
      orderBy: { name: "asc" },
      take: 200,
    }),
    prisma.category.findMany({ where: { tenantId: s.tenantId }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Ürünler</div>
          <div className="page-sub">{products.length} ürün listeleniyor</div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link href="/panel/urunler/excel" className="btn">Excel Aktarım</Link>
          <Link href="/panel/urunler/yeni" className="btn btn-primary">+ Yeni Ürün</Link>
        </div>
      </div>

      <form method="get" style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Ürün adı veya kodu..."
          className="inp"
          style={{ maxWidth: 320 }}
        />
        <select name="cat" defaultValue={cat ?? ""} className="inp" style={{ maxWidth: 200 }}>
          <option value="">Tüm Kategoriler</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button type="submit" className="btn">Ara</button>
        {(q || cat) && <Link href="/panel/urunler" className="btn">Temizle</Link>}
      </form>

      <div className="card">
        <div className="table-wrap">
          {products.length === 0 ? (
            <div className="empty">
              <div className="empty-title">Henüz ürün yok</div>
              <div className="empty-sub">İlk ürününü ekleyerek başla veya Excel'den toplu yükle</div>
              <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                <Link href="/panel/urunler/excel" className="btn">Excel Yükle</Link>
                <Link href="/panel/urunler/yeni" className="btn btn-primary">+ Yeni Ürün</Link>
              </div>
            </div>
          ) : (
            <table className="data">
              <thead>
                <tr>
                  <th>Kod</th>
                  <th>Ürün</th>
                  <th>Kategori</th>
                  <th>Raf</th>
                  <th>Birim</th>
                  <th className="td-num">Satış</th>
                  <th className="td-num">Stok</th>
                  <th>Durum</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const status = p.stock <= 0 ? "bad" : p.stock <= p.minStock ? "warn" : "good";
                  const label = p.stock <= 0 ? "Tükendi" : p.stock <= p.minStock ? "Az kaldı" : "Stokta";
                  return (
                    <tr key={p.id}>
                      <td className="num" style={{ color: "var(--accent)", fontWeight: 600 }}>{p.code}</td>
                      <td>{p.name}</td>
                      <td className="muted">{p.category?.name ?? "—"}</td>
                      <td>
                        {p.shelf ? (
                          <span className="pill" style={{ background: "var(--accent-soft)", color: "var(--accent)", fontFamily: "var(--font-num)" }}>
                            📍 {p.shelf.code}
                          </span>
                        ) : <span className="muted">—</span>}
                      </td>
                      <td className="muted">{p.unit}</td>
                      <td className="td-num">{num(p.salePrice)}</td>
                      <td className="td-num">{num(p.stock, 0)}</td>
                      <td><span className={"pill " + status}>{label}</span></td>
                      <td style={{ textAlign: "right" }}>
                        <Link href={`/panel/urunler/${p.id}`} className="btn" style={{ padding: "4px 10px", fontSize: 11 }}>
                          Düzenle
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
