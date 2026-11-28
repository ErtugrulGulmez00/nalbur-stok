import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl, dt } from "@/lib/fmt";
import { POSClient } from "./pos-client";
import { createSale } from "./actions";

export default async function SalesPage() {
  const s = await requireSession();

  const [products, parties, recentSales, nextNum] = await Promise.all([
    prisma.product.findMany({
      where: { tenantId: s.tenantId },
      include: { shelf: true },
      orderBy: { name: "asc" },
    }),
    prisma.party.findMany({
      where: { tenantId: s.tenantId, OR: [{ kind: "customer" }, { kind: "both" }] },
      orderBy: { name: "asc" },
    }),
    prisma.sale.findMany({
      where: { tenantId: s.tenantId },
      include: { party: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.sale.aggregate({
      where: { tenantId: s.tenantId },
      _max: { number: true },
    }),
  ]);

  const nextNumber = (nextNum._max.number ?? 0) + 1;

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Hızlı Satış</div>
          <div className="page-sub">Fiş #{nextNumber}</div>
        </div>
      </div>

      <POSClient
        products={products.map((p) => ({
          id: p.id, code: p.code, name: p.name, salePrice: p.salePrice, stock: p.stock,
          unit: p.unit, vatRate: p.vatRate, shelfCode: p.shelf?.code ?? null,
        }))}
        parties={parties.map((p) => ({ id: p.id, name: p.name, balance: p.balance }))}
        onSubmit={createSale}
      />

      <div style={{ marginTop: 24 }}>
        <div className="card">
          <div className="card-head">
            <div className="card-title">Son Satışlar</div>
          </div>
          <div className="table-wrap">
            {recentSales.length === 0 ? (
              <div style={{ padding: 20, textAlign: "center", color: "var(--fg-mute)", fontSize: 13 }}>
                Henüz satış yok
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
                    <th></th>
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
                      <td style={{ textAlign: "right" }}>
                        <Link href={`/panel/satis/${x.id}/fatura`} className="btn" style={{ padding: "4px 10px", fontSize: 11 }}>
                          Fatura
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
