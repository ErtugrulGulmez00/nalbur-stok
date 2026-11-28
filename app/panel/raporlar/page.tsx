import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl } from "@/lib/fmt";

export default async function ReportsPage() {
  const s = await requireSession();
  const tenantId = s.tenantId;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [monthlySales, totalProducts, totalParties, allSales] = await Promise.all([
    prisma.sale.findMany({
      where: { tenantId, createdAt: { gte: monthStart } },
      include: { items: { include: { product: true } } },
    }),
    prisma.product.count({ where: { tenantId } }),
    prisma.party.count({ where: { tenantId } }),
    prisma.sale.findMany({
      where: { tenantId },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
  ]);

  const monthlyTotal = monthlySales.reduce((a, b) => a + b.total, 0);
  const monthlyCount = monthlySales.length;
  const avgBasket = monthlyCount > 0 ? monthlyTotal / monthlyCount : 0;

  // Compute profit per product
  const productStats = new Map<string, { name: string; quantity: number; revenue: number; cost: number }>();
  for (const sale of allSales) {
    for (const item of sale.items) {
      const key = item.productId;
      const existing = productStats.get(key) ?? { name: item.name, quantity: 0, revenue: 0, cost: 0 };
      existing.quantity += item.quantity;
      existing.revenue += item.total;
      existing.cost += item.quantity * (item.product?.purchasePrice ?? 0);
      productStats.set(key, existing);
    }
  }
  const topProfit = [...productStats.values()]
    .map((p) => ({ ...p, profit: p.revenue - p.cost, margin: p.revenue > 0 ? ((p.revenue - p.cost) / p.revenue) * 100 : 0 }))
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 10);

  const totalProfit = [...productStats.values()].reduce((a, b) => a + (b.revenue - b.cost), 0);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Raporlar</div>
          <div className="page-sub">
            {now.toLocaleDateString("tr-TR", { month: "long", year: "numeric" })}
          </div>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Aylık Ciro</div>
          <div className="kpi-value">{tl(monthlyTotal)}</div>
          <div className="kpi-sub">{monthlyCount} işlem</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Toplam Kâr (Tüm Zamanlar)</div>
          <div className="kpi-value" style={{ color: totalProfit >= 0 ? "var(--good)" : "var(--bad)" }}>{tl(totalProfit)}</div>
          <div className="kpi-sub">Alış-satış farkı</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Ortalama Sepet</div>
          <div className="kpi-value">{tl(avgBasket)}</div>
          <div className="kpi-sub">Aylık</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Ürün / Cari</div>
          <div className="kpi-value">{totalProducts} / {totalParties}</div>
          <div className="kpi-sub">Toplam</div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">En Kârlı Ürünler (Tüm Zamanlar)</div>
        </div>
        <div className="table-wrap">
          {topProfit.length === 0 ? (
            <div style={{ padding: 30, textAlign: "center", color: "var(--fg-mute)", fontSize: 13 }}>
              Henüz satış kaydı yok
            </div>
          ) : (
            <table className="data">
              <thead>
                <tr>
                  <th>Ürün</th>
                  <th className="td-num">Satılan Miktar</th>
                  <th className="td-num">Ciro</th>
                  <th className="td-num">Maliyet</th>
                  <th className="td-num">Kâr</th>
                  <th className="td-num">Marj</th>
                </tr>
              </thead>
              <tbody>
                {topProfit.map((p, i) => (
                  <tr key={i}>
                    <td>{p.name}</td>
                    <td className="td-num">{p.quantity.toFixed(0)}</td>
                    <td className="td-num">{tl(p.revenue)}</td>
                    <td className="td-num muted">{tl(p.cost)}</td>
                    <td className="td-num" style={{ color: "var(--good)", fontWeight: 600 }}>{tl(p.profit)}</td>
                    <td className="td-num"><span className="pill good">%{p.margin.toFixed(0)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
