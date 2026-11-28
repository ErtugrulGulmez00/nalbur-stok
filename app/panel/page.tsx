import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl, dt } from "@/lib/fmt";

export default async function DashboardPage() {
  const s = await requireSession();
  const tenantId = s.tenantId;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [todaySales, totalProducts, lowStock, cash, cariDebtors, recentSales] = await Promise.all([
    prisma.sale.findMany({
      where: { tenantId, createdAt: { gte: todayStart } },
      include: { items: true },
    }),
    prisma.product.count({ where: { tenantId } }),
    prisma.product.findMany({
      where: { tenantId, stock: { lte: prisma.product.fields.minStock } },
      take: 5,
      orderBy: { stock: "asc" },
    }),
    prisma.cashAccount.findMany({ where: { tenantId } }),
    prisma.party.findMany({
      where: { tenantId, balance: { gt: 0 } },
      orderBy: { balance: "desc" },
      take: 1,
    }),
    prisma.sale.findMany({
      where: { tenantId },
      include: { party: true, items: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const dailyTotal = todaySales.reduce((a, b) => a + b.total, 0);
  const cashTotal = cash.find((c) => c.kind === "cash")?.balance ?? 0;
  const totalCari = await prisma.party.aggregate({
    where: { tenantId, balance: { gt: 0 } },
    _sum: { balance: true },
  });

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Bugün</div>
          <div className="page-sub">{new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href="/panel/satis" className="btn btn-primary">+ Yeni Satış</Link>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="notice warn">
          ⚠️ <b>{lowStock.length} ürün</b> kritik stok seviyesinde — sipariş vermeyi unutma
        </div>
      )}

      <div className="kpis">
        <div className="kpi accent-2">
          <div className="kpi-label">Günlük Satış</div>
          <div className="kpi-value">{tl(dailyTotal)}</div>
          <div className="kpi-sub">{todaySales.length} işlem</div>
        </div>
        <div className="kpi good">
          <div className="kpi-label">Kasa</div>
          <div className="kpi-value">{tl(cashTotal)}</div>
          <div className="kpi-sub">Nakit</div>
        </div>
        <div className="kpi warn">
          <div className="kpi-label">Veresiye Toplam</div>
          <div className="kpi-value">{tl(totalCari._sum.balance ?? 0)}</div>
          <div className="kpi-sub">{cariDebtors.length > 0 ? "En borçlu: " + cariDebtors[0].name : "Borçlu müşteri yok"}</div>
        </div>
        <div className="kpi accent">
          <div className="kpi-label">Ürün Sayısı</div>
          <div className="kpi-value">{totalProducts}</div>
          <div className="kpi-sub">{lowStock.length} kritik stok</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }} className="dash-grid">
        <div className="card">
          <div className="card-head">
            <div className="card-title">Son Satışlar</div>
            <Link href="/panel/satis" style={{ color: "var(--accent)", fontSize: 12, textDecoration: "none", fontWeight: 500 }}>
              Yeni →
            </Link>
          </div>
          <div className="table-wrap">
            {recentSales.length === 0 ? (
              <div style={{ padding: 24, textAlign: "center", color: "var(--fg-mute)", fontSize: 13 }}>
                Henüz satış yok — ilk satışı yapmak için &quot;Yeni Satış&quot;a tıkla
              </div>
            ) : (
              <table className="data">
                <thead>
                  <tr>
                    <th>Tarih</th>
                    <th>Fiş</th>
                    <th>Müşteri</th>
                    <th>Ödeme</th>
                    <th className="td-num">Tutar</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSales.map((x) => (
                    <tr key={x.id}>
                      <td className="muted" style={{ fontSize: 12 }}>{dt(x.createdAt)}</td>
                      <td className="num">#{x.number}</td>
                      <td>{x.party?.name ?? "Peşin Müşteri"}</td>
                      <td>
                        {x.paymentMethod === "cash" && <span className="pill good">Nakit</span>}
                        {x.paymentMethod === "card" && <span className="pill good">Kart</span>}
                        {x.paymentMethod === "credit" && <span className="pill warn">Veresiye</span>}
                      </td>
                      <td className="td-num">{tl(x.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title">Kritik Stok</div>
            <Link href="/panel/urunler" style={{ color: "var(--accent)", fontSize: 12, textDecoration: "none", fontWeight: 500 }}>
              Tümü →
            </Link>
          </div>
          <div className="table-wrap">
            {lowStock.length === 0 ? (
              <div style={{ padding: 24, textAlign: "center", color: "var(--fg-mute)", fontSize: 13 }}>
                Hepsi yolunda — kritik stok yok
              </div>
            ) : (
              <table className="data">
                <thead>
                  <tr>
                    <th>Ürün</th>
                    <th className="td-num">Kalan</th>
                    <th className="td-num">Min</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStock.map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td className="td-num">
                        <span className={"pill " + (p.stock <= 0 ? "bad" : "warn")}>{p.stock}</span>
                      </td>
                      <td className="td-num muted">{p.minStock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .dash-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
