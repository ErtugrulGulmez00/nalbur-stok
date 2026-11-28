import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl } from "@/lib/fmt";

export default async function CariPage() {
  const s = await requireSession();

  const parties = await prisma.party.findMany({
    where: { tenantId: s.tenantId },
    orderBy: { name: "asc" },
  });

  const customersOwed = parties.filter((p) => p.balance > 0).reduce((a, b) => a + b.balance, 0);
  const owedToSuppliers = Math.abs(parties.filter((p) => p.balance < 0).reduce((a, b) => a + b.balance, 0));
  const net = customersOwed - owedToSuppliers;

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Cari Hesap</div>
          <div className="page-sub">Müşteri ve tedarikçi bakiyeleri</div>
        </div>
        <Link href="/panel/cari/yeni" className="btn btn-primary">+ Yeni Cari</Link>
      </div>

      <div className="kpis" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <div className="kpi good">
          <div className="kpi-label">Müşteriler Bize Borçlu</div>
          <div className="kpi-value" style={{ color: "var(--good)" }}>{tl(customersOwed)}</div>
        </div>
        <div className="kpi bad">
          <div className="kpi-label">Biz Tedarikçiye Borçluyuz</div>
          <div className="kpi-value" style={{ color: "var(--bad)" }}>{tl(owedToSuppliers)}</div>
        </div>
        <div className={"kpi " + (net >= 0 ? "accent" : "warn")}>
          <div className="kpi-label">Net Pozisyon</div>
          <div className="kpi-value" style={{ color: net >= 0 ? "var(--good)" : "var(--bad)" }}>
            {net >= 0 ? "+" : ""}{tl(net)}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">Veresiye Defteri</div>
        </div>
        <div className="table-wrap">
          {parties.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--fg-mute)" }}>
              <div style={{ fontWeight: 500, marginBottom: 6 }}>Henüz cari yok</div>
              <div style={{ fontSize: 13, marginBottom: 14 }}>Müşteri veya tedarikçi ekleyerek başla</div>
              <Link href="/panel/cari/yeni" className="btn btn-primary">+ Yeni Cari Ekle</Link>
            </div>
          ) : (
            <table className="data">
              <thead>
                <tr>
                  <th>Ad</th>
                  <th>Tür</th>
                  <th>Telefon</th>
                  <th className="td-num">Bakiye</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {parties.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td className="muted">
                      {p.kind === "customer" ? "Müşteri" : p.kind === "supplier" ? "Tedarikçi" : "İkisi"}
                    </td>
                    <td className="muted num">{p.phone ?? "—"}</td>
                    <td className="td-num" style={{ color: p.balance > 0 ? "var(--bad)" : p.balance < 0 ? "var(--good)" : "var(--fg-mute)", fontWeight: 600 }}>
                      {p.balance > 0 ? "-" : p.balance < 0 ? "+" : ""}{tl(Math.abs(p.balance))}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Link href={`/panel/cari/${p.id}`} className="btn" style={{ padding: "4px 10px", fontSize: 11 }}>
                        Ekstre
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
  );
}
