import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { num, dt } from "@/lib/fmt";

export default async function SayimListPage() {
  const s = await requireSession();

  const counts = await prisma.stockCount.findMany({
    where: { tenantId: s.tenantId },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Stok Sayımı</div>
          <div className="page-sub">Fiziksel sayım yap, farkları sistem otomatik düzeltir</div>
        </div>
        <Link href="/panel/sayim/yeni" className="btn btn-primary">+ Yeni Sayım</Link>
      </div>

      <div className="card">
        <div className="card-head"><div className="card-title">Geçmiş Sayımlar</div></div>
        {counts.length === 0 ? (
          <div className="empty">
            <div className="empty-title">Henüz sayım yapılmadı</div>
            <div className="empty-sub">Raf bazlı sayım yaparak stokları fiziksel miktarla senkronla</div>
            <Link href="/panel/sayim/yeni" className="btn btn-primary">+ İlk Sayımı Başlat</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>No</th>
                  <th>Not</th>
                  <th className="td-num">Ürün</th>
                  <th className="td-num">Fark</th>
                </tr>
              </thead>
              <tbody>
                {counts.map((c) => {
                  const totalDiff = c.items.reduce((a, b) => a + b.difference, 0);
                  return (
                    <tr key={c.id}>
                      <td className="muted" style={{ fontSize: 13 }}>{dt(c.createdAt)}</td>
                      <td className="num">#{c.number}</td>
                      <td>{c.note ?? "—"}</td>
                      <td className="td-num">{c.items.length}</td>
                      <td className="td-num" style={{ color: totalDiff === 0 ? "var(--good)" : totalDiff > 0 ? "var(--good)" : "var(--bad)", fontWeight: 700 }}>
                        {totalDiff > 0 ? "+" : ""}{num(totalDiff, 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
