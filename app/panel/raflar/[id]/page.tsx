import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl, num } from "@/lib/fmt";

export default async function ShelfDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSession();
  const { id } = await params;

  const shelf = await prisma.shelf.findFirst({
    where: { id, tenantId: s.tenantId },
    include: {
      products: { include: { category: true }, orderBy: { name: "asc" } },
    },
  });
  if (!shelf) notFound();

  async function update(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const code = String(formData.get("code") || "").trim().toUpperCase();
    const name = String(formData.get("name") || "").trim() || null;
    const area = String(formData.get("area") || "").trim() || null;
    const note = String(formData.get("note") || "").trim() || null;
    await prisma.shelf.updateMany({
      where: { id, tenantId: ss.tenantId },
      data: { code, name, area, note },
    });
    redirect(`/panel/raflar/${id}`);
  }

  async function del() {
    "use server";
    const ss = await requireSession();
    await prisma.product.updateMany({ where: { shelfId: id, tenantId: ss.tenantId }, data: { shelfId: null } });
    await prisma.shelf.deleteMany({ where: { id, tenantId: ss.tenantId } });
    redirect("/panel/raflar");
  }

  const totalValue = shelf.products.reduce((a, b) => a + b.stock * b.purchasePrice, 0);
  const totalItems = shelf.products.reduce((a, b) => a + b.stock, 0);

  return (
    <div>
      <div className="page-head">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{
              fontFamily: "var(--font-num)",
              fontSize: 36,
              fontWeight: 800,
              color: "var(--accent)",
              background: "var(--accent-soft)",
              padding: "6px 18px",
              borderRadius: 12,
            }}>
              {shelf.code}
            </span>
            <div>
              <div className="page-title" style={{ fontSize: 26 }}>{shelf.name || "Raf"}</div>
              <div className="page-sub">
                <Link href="/panel/raflar" style={{ color: "var(--fg-mute)" }}>← Raflar</Link>
                {shelf.area && <> · {shelf.area}</>}
              </div>
            </div>
          </div>
        </div>
        <Link href={`/panel/sayim/yeni?raf=${shelf.id}`} className="btn btn-primary">📋 Bu Rafı Say</Link>
      </div>

      <div className="kpis" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <div className="kpi accent"><div className="kpi-label">Ürün Çeşidi</div><div className="kpi-value">{shelf.products.length}</div></div>
        <div className="kpi good"><div className="kpi-label">Toplam Miktar</div><div className="kpi-value">{num(totalItems, 0)}</div></div>
        <div className="kpi accent-2"><div className="kpi-label">Stok Değeri (alış)</div><div className="kpi-value">{tl(totalValue)}</div></div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 24 }} className="raf-detail-grid">
        <div className="card">
          <div className="card-head"><div className="card-title">Bu Raftaki Ürünler</div></div>
          {shelf.products.length === 0 ? (
            <div className="empty">
              <div className="empty-title">Henüz ürün atanmamış</div>
              <div className="empty-sub">Ürün düzenleme ekranından bu rafı seç</div>
              <Link href="/panel/urunler" className="btn">Ürünlere git</Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Kod</th>
                    <th>Ürün</th>
                    <th className="td-num">Stok</th>
                    <th className="td-num">Satış</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {shelf.products.map((p) => (
                    <tr key={p.id}>
                      <td className="num" style={{ color: "var(--accent)", fontWeight: 700 }}>{p.code}</td>
                      <td>{p.name}</td>
                      <td className="td-num">{num(p.stock, 0)} <span className="muted">{p.unit}</span></td>
                      <td className="td-num">{tl(p.salePrice)}</td>
                      <td style={{ textAlign: "right" }}>
                        <Link href={`/panel/urunler/${p.id}`} className="btn btn-sm">Düzenle</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <form action={update} className="card" style={{ alignSelf: "start" }}>
          <div className="card-head"><div className="card-title">Raf Bilgileri</div></div>
          <div style={{ padding: 20, display: "grid", gap: 14 }}>
            <div>
              <label className="label">Kod</label>
              <input name="code" defaultValue={shelf.code} className="inp" style={{ fontFamily: "var(--font-num)", fontWeight: 700 }} />
            </div>
            <div>
              <label className="label">Açıklama</label>
              <input name="name" defaultValue={shelf.name ?? ""} className="inp" />
            </div>
            <div>
              <label className="label">Bölge</label>
              <input name="area" defaultValue={shelf.area ?? ""} className="inp" />
            </div>
            <div>
              <label className="label">Not</label>
              <textarea name="note" defaultValue={shelf.note ?? ""} className="inp" rows={2} />
            </div>
            <button type="submit" className="btn btn-primary">Güncelle</button>
          </div>
        </form>
      </div>

      <form action={del} style={{ marginTop: 20 }}>
        <button type="submit" className="btn btn-danger">Rafı Sil</button>
        <span className="muted" style={{ marginLeft: 12, fontSize: 13 }}>Ürünler silinmez, rafsız kalır</span>
      </form>

      <style>{`
        @media (max-width: 960px) {
          .raf-detail-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
