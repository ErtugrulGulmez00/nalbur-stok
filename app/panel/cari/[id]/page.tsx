import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl, dt } from "@/lib/fmt";

export default async function PartyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSession();
  const { id } = await params;

  const party = await prisma.party.findFirst({
    where: { id, tenantId: s.tenantId },
    include: {
      cariMovements: { orderBy: { createdAt: "desc" }, take: 100 },
    },
  });
  if (!party) notFound();

  async function addPayment(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const amount = Number(formData.get("amount") || 0);
    const direction = String(formData.get("direction") || "credit");
    const description = String(formData.get("description") || "Ödeme / Tahsilat");
    if (amount <= 0) redirect(`/panel/cari/${id}`);

    const cashAccounts = await prisma.cashAccount.findMany({ where: { tenantId: ss.tenantId } });
    const cashAcc = cashAccounts.find((a) => a.kind === "cash");

    await prisma.$transaction(async (tx) => {
      await tx.cariMovement.create({
        data: { partyId: id, direction, amount, description },
      });
      await tx.party.update({
        where: { id },
        data: { balance: { increment: direction === "debit" ? amount : -amount } },
      });
      if (cashAcc) {
        await tx.cashMovement.create({
          data: {
            tenantId: ss.tenantId,
            cashAccountId: cashAcc.id,
            direction: direction === "credit" ? "in" : "out", // credit = tahsilat = kasaya girer
            amount,
            description: `${party?.name}: ${description}`,
          },
        });
        await tx.cashAccount.update({
          where: { id: cashAcc.id },
          data: { balance: { increment: direction === "credit" ? amount : -amount } },
        });
      }
    });
    redirect(`/panel/cari/${id}`);
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">{party.name}</div>
          <div className="page-sub">
            <Link href="/panel/cari" style={{ color: "var(--fg-mute)" }}>← Cari hesap</Link>
            {" · "}
            <span className="muted">{party.kind === "customer" ? "Müşteri" : party.kind === "supplier" ? "Tedarikçi" : "İkisi"}</span>
            {party.phone && <> · <span className="muted">{party.phone}</span></>}
          </div>
        </div>
        <div className="kpi" style={{ padding: "10px 16px", minWidth: 180 }}>
          <div className="kpi-label">Bakiye</div>
          <div className="kpi-value" style={{ color: party.balance > 0 ? "var(--bad)" : party.balance < 0 ? "var(--good)" : "inherit", fontSize: 18 }}>
            {party.balance > 0 ? "-" : party.balance < 0 ? "+" : ""}{tl(Math.abs(party.balance))}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16 }} className="cari-grid">
        <div className="card">
          <div className="card-head">
            <div className="card-title">Hareketler</div>
          </div>
          <div className="table-wrap">
            {party.cariMovements.length === 0 ? (
              <div style={{ padding: 30, textAlign: "center", color: "var(--fg-mute)", fontSize: 13 }}>
                Henüz hareket yok
              </div>
            ) : (
              <table className="data">
                <thead>
                  <tr>
                    <th>Tarih</th>
                    <th>Açıklama</th>
                    <th className="td-num">Borç</th>
                    <th className="td-num">Alacak</th>
                  </tr>
                </thead>
                <tbody>
                  {party.cariMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="muted" style={{ fontSize: 12 }}>{dt(m.createdAt)}</td>
                      <td>{m.description}</td>
                      <td className="td-num" style={{ color: m.direction === "debit" ? "var(--bad)" : undefined }}>
                        {m.direction === "debit" ? tl(m.amount) : ""}
                      </td>
                      <td className="td-num" style={{ color: m.direction === "credit" ? "var(--good)" : undefined }}>
                        {m.direction === "credit" ? tl(m.amount) : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <form action={addPayment} className="card" style={{ padding: 16, alignSelf: "start" }}>
          <div className="card-title" style={{ marginBottom: 12 }}>Tahsilat / Ödeme Ekle</div>
          <div style={{ marginBottom: 10 }}>
            <label className="label">İşlem</label>
            <select name="direction" className="inp">
              <option value="credit">Tahsilat (ondan para aldım)</option>
              <option value="debit">Ödeme (ona para verdim / borç ekle)</option>
            </select>
          </div>
          <div style={{ marginBottom: 10 }}>
            <label className="label">Tutar (₺)</label>
            <input name="amount" type="number" step="0.01" min="0" required className="inp" />
          </div>
          <div style={{ marginBottom: 14 }}>
            <label className="label">Açıklama</label>
            <input name="description" className="inp" placeholder="Nakit tahsilat, çek vb." />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }}>
            Kaydet
          </button>
        </form>
      </div>

      <style>{`
        @media (max-width: 900px) { .cari-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  );
}
