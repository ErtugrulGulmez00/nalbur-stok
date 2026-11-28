import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl, dt } from "@/lib/fmt";

export default async function PurchasesPage() {
  const s = await requireSession();
  const purchases = await prisma.purchase.findMany({
    where: { tenantId: s.tenantId },
    include: { party: true, items: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Alışlar</div>
          <div className="page-sub">Tedarikçilerden gelen faturalar</div>
        </div>
        <Link href="/panel/alis/yeni" className="btn btn-primary">+ Yeni Alış</Link>
      </div>

      <div className="card">
        <div className="table-wrap">
          {purchases.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--fg-mute)" }}>
              <div style={{ fontWeight: 500, marginBottom: 6 }}>Henüz alış kaydı yok</div>
              <div style={{ fontSize: 13, marginBottom: 14 }}>Tedarikçinden gelen ilk faturayı kaydet</div>
              <Link href="/panel/alis/yeni" className="btn btn-primary">+ Yeni Alış Faturası</Link>
            </div>
          ) : (
            <table className="data">
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Belge</th>
                  <th>Tedarikçi</th>
                  <th>Fatura No</th>
                  <th>Ödeme</th>
                  <th className="td-num">Tutar</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((p) => (
                  <tr key={p.id}>
                    <td className="muted" style={{ fontSize: 12 }}>{dt(p.createdAt)}</td>
                    <td className="num">#{p.number}</td>
                    <td>{p.party.name}</td>
                    <td className="muted num">{p.invoiceNo ?? "—"}</td>
                    <td>
                      {p.paymentMethod === "cash" && <span className="pill good">Nakit</span>}
                      {p.paymentMethod === "bank" && <span className="pill good">Havale</span>}
                      {p.paymentMethod === "credit" && <span className="pill warn">Vadeli</span>}
                    </td>
                    <td className="td-num">{tl(p.total)}</td>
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
