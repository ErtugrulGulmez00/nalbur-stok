import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl, dt } from "@/lib/fmt";

export default async function KasaPage() {
  const s = await requireSession();

  const [accounts, movements] = await Promise.all([
    prisma.cashAccount.findMany({
      where: { tenantId: s.tenantId },
      orderBy: { kind: "asc" },
    }),
    prisma.cashMovement.findMany({
      where: { tenantId: s.tenantId },
      include: { cashAccount: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayMoves = movements.filter((m) => new Date(m.createdAt) >= todayStart);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Kasa &amp; Banka</div>
          <div className="page-sub">Tüm para hareketleri</div>
        </div>
      </div>

      <div className="kpis" style={{ gridTemplateColumns: `repeat(${Math.max(accounts.length, 1)}, 1fr)` }}>
        {accounts.map((a) => (
          <div key={a.id} className="kpi">
            <div className="kpi-label">{a.name}</div>
            <div className="kpi-value" style={{ color: a.balance < 0 ? "var(--bad)" : "inherit" }}>{tl(a.balance)}</div>
            <div className="kpi-sub">{a.kind === "cash" ? "Nakit" : a.kind === "bank" ? "Banka" : "POS"}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">Hareketler</div>
          <span className="muted" style={{ fontSize: 12 }}>Bugün: {todayMoves.length} hareket</span>
        </div>
        <div className="table-wrap">
          {movements.length === 0 ? (
            <div style={{ padding: 30, textAlign: "center", color: "var(--fg-mute)", fontSize: 13 }}>
              Henüz hareket yok. Satış veya alış yaptıkça buraya otomatik yansıyacak.
            </div>
          ) : (
            <table className="data">
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Hesap</th>
                  <th>Açıklama</th>
                  <th className="td-num">Giriş</th>
                  <th className="td-num">Çıkış</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="muted" style={{ fontSize: 12 }}>{dt(m.createdAt)}</td>
                    <td className="muted">{m.cashAccount.name}</td>
                    <td>{m.description}</td>
                    <td className="td-num" style={{ color: m.direction === "in" ? "var(--good)" : undefined }}>
                      {m.direction === "in" ? tl(m.amount) : ""}
                    </td>
                    <td className="td-num" style={{ color: m.direction === "out" ? "var(--bad)" : undefined }}>
                      {m.direction === "out" ? tl(m.amount) : ""}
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
