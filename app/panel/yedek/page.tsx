import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { YedekClient } from "./yedek-client";
import { exportBackup, restoreBackup } from "./actions";
import { dt } from "@/lib/fmt";

export default async function YedekPage() {
  const s = await requireSession();

  // Son yedek tarihi bilgisi için (hafıza yok şu an, ama DB counts gösterelim)
  const [productCount, partyCount, saleCount] = await Promise.all([
    prisma.product.count({ where: { tenantId: s.tenantId } }),
    prisma.party.count({ where: { tenantId: s.tenantId } }),
    prisma.sale.count({ where: { tenantId: s.tenantId } }),
  ]);

  return (
    <div style={{ maxWidth: 900 }}>
      <div className="page-head">
        <div>
          <div className="page-title">💾 Yedek</div>
          <div className="page-sub">Verilerini bilgisayarına indir, sorun olursa geri yükle</div>
        </div>
      </div>

      <div className="notice info" style={{ marginBottom: 24 }}>
        <div>
          <b>Niye yedek önemli?</b> Sunucu çökebilir, bilgisayarın bozulabilir, yanlışlıkla
          veri silebilirsin. Yedeğin varsa 2 dakikada eski haline dönersin.
          <br />
          <span style={{ fontSize: 13, color: "var(--fg-mute)" }}>Öneri: Haftada bir yedek al, Google Drive veya USB'ye kopyala.</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }} className="yedek-grid">
        <YedekClient onExport={exportBackup} onRestore={restoreBackup} />

        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>📊 Mevcut Verilerin</div>
          <div style={{ display: "grid", gap: 10, fontSize: 15 }}>
            <Row label="Ürün" value={productCount} />
            <Row label="Cari (müşteri + tedarikçi)" value={partyCount} />
            <Row label="Satış" value={saleCount} />
          </div>
          <div style={{ marginTop: 20, padding: 14, background: "var(--surface-2)", borderRadius: 10, fontSize: 13, color: "var(--fg-mute)", lineHeight: 1.6 }}>
            <b style={{ color: "var(--fg)" }}>⚠️ Yedek yüklemek mevcut tüm verini silip yerine dosyadakini koyar.</b>
            {" "}Yüklemeden önce mevcut veriler önemliyse önce onu da indir.
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 760px) { .yedek-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
      <span className="muted">{label}</span>
      <span style={{ fontFamily: "var(--font-num)", fontWeight: 700, fontSize: 17 }}>{value}</span>
    </div>
  );
}
