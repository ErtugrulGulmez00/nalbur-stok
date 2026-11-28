import { notFound } from "next/navigation";
import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tl, num, dOnly } from "@/lib/fmt";
import { PrintBtn } from "./print-btn";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSession();
  const { id } = await params;

  const sale = await prisma.sale.findFirst({
    where: { id, tenantId: s.tenantId },
    include: {
      items: { include: { product: true } },
      party: true,
      tenant: true,
      user: true,
    },
  });
  if (!sale) notFound();

  return (
    <div>
      <div className="page-head no-print">
        <div>
          <div className="page-title">Fatura #{sale.number}</div>
          <div className="page-sub">
            <Link href="/panel/satis" style={{ color: "var(--fg-mute)" }}>← Satışlara dön</Link>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <PrintBtn />
        </div>
      </div>

      <div className="invoice-wrap">
        <article className="invoice">
          <header className="inv-head">
            <div className="inv-brand">
              <div className="inv-mark">N</div>
              <div>
                <div className="inv-biz">{sale.tenant.name}</div>
                <div className="inv-biz-sub">Nalburiye · Hırdavat</div>
              </div>
            </div>
            <div className="inv-meta">
              <div className="inv-doc-type">FATURA</div>
              <div className="inv-doc-no">№ 2026-{String(sale.number).padStart(4, "0")}</div>
            </div>
          </header>

          <section className="inv-parties">
            <div className="inv-party">
              <div className="inv-party-label">Satıcı</div>
              <div className="inv-party-name">{sale.tenant.name}</div>
              <div className="inv-party-line">Düzenleyen: {sale.user.name}</div>
            </div>
            <div className="inv-party">
              <div className="inv-party-label">Alıcı</div>
              <div className="inv-party-name">{sale.party?.name ?? "Peşin Müşteri"}</div>
              {sale.party?.phone && <div className="inv-party-line">Tel: {sale.party.phone}</div>}
              {sale.party?.taxNumber && <div className="inv-party-line">VKN: {sale.party.taxNumber}</div>}
              {sale.party?.address && <div className="inv-party-line">{sale.party.address}</div>}
            </div>
            <div className="inv-party">
              <div className="inv-party-label">Belge</div>
              <dl className="inv-kv">
                <dt>Tarih</dt><dd>{dOnly(sale.createdAt)}</dd>
                <dt>Saat</dt><dd>{new Date(sale.createdAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</dd>
                <dt>Ödeme</dt><dd>{sale.paymentMethod === "cash" ? "Nakit" : sale.paymentMethod === "card" ? "Kart" : "Veresiye"}</dd>
              </dl>
            </div>
          </section>

          <table className="inv-table">
            <thead>
              <tr>
                <th className="col-no">№</th>
                <th>Ürün Açıklaması</th>
                <th className="col-unit">Birim</th>
                <th className="col-qty">Miktar</th>
                <th className="col-price">Birim Fiyat</th>
                <th className="col-vat">KDV</th>
                <th className="col-total">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((it, idx) => (
                <tr key={it.id}>
                  <td className="col-no">{idx + 1}</td>
                  <td>
                    <div className="item-name">{it.name}</div>
                    <div className="item-sub">Kod: {it.product.code}</div>
                  </td>
                  <td className="col-unit">{it.product.unit}</td>
                  <td className="col-qty td-num">{num(it.quantity, 0)}</td>
                  <td className="col-price td-num">{num(it.unitPrice)}</td>
                  <td className="col-vat td-num">%{it.vatRate}</td>
                  <td className="col-total td-num">{num(it.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <section className="inv-foot">
            <div className="inv-notes">
              <div className="inv-notes-label">Not</div>
              <div className="inv-notes-text">
                {sale.paymentMethod === "credit" && sale.party
                  ? `Veresiye satış — ${sale.party.name} cari bakiyesi güncellendi.`
                  : "Teslim alındı, iade koşulu 7 gün."}
              </div>
            </div>
            <div className="inv-totals">
              <div className="inv-tot-row"><span>Ara Toplam</span><span className="td-num">{tl(sale.subtotal)}</span></div>
              <div className="inv-tot-row"><span>KDV</span><span className="td-num">{tl(sale.vatTotal)}</span></div>
              <div className="inv-tot-row grand"><span>Genel Toplam</span><span className="td-num">{tl(sale.total)}</span></div>
            </div>
          </section>

          <section className="inv-sign">
            <div className="inv-sign-box">
              <div className="inv-sign-line"></div>
              <div className="inv-sign-label">Düzenleyen</div>
              <div className="inv-sign-name">{sale.user.name}</div>
            </div>
            <div className="inv-sign-box">
              <div className="inv-sign-line"></div>
              <div className="inv-sign-label">Teslim Alan</div>
              <div className="inv-sign-name">{sale.party?.name ?? ""}</div>
            </div>
          </section>
        </article>
      </div>

      <style>{invoiceCSS}</style>
    </div>
  );
}

const invoiceCSS = `
.invoice-wrap { display: flex; justify-content: center; padding: 10px 0 40px; }
.invoice {
  width: 100%; max-width: 820px; background: #ffffff; color: #1c1915;
  border: 1px solid var(--line); border-radius: 10px;
  padding: 44px 48px 36px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 10px 40px rgba(0,0,0,0.06);
}
.inv-head { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 22px; border-bottom: 2px solid #1c1915; margin-bottom: 26px; }
.inv-brand { display: flex; gap: 14px; align-items: center; }
.inv-mark { width: 46px; height: 46px; background: #b5471a; color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 22px; border-radius: 4px; }
.inv-biz { font-size: 18px; font-weight: 700; color: #1c1915; }
.inv-biz-sub { font-size: 11px; color: #6b6252; text-transform: uppercase; letter-spacing: 0.12em; margin-top: 3px; }
.inv-meta { text-align: right; }
.inv-doc-type { font-size: 24px; font-weight: 700; letter-spacing: 0.22em; color: #1c1915; }
.inv-doc-no { font-family: var(--font-num); font-size: 13px; color: #6b6252; margin-top: 4px; }
.inv-parties { display: grid; grid-template-columns: 1.1fr 1.1fr 0.9fr; gap: 32px; padding-bottom: 28px; border-bottom: 1px solid #e4ddd0; margin-bottom: 22px; }
.inv-party-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #8f8673; margin-bottom: 8px; font-weight: 600; }
.inv-party-name { font-weight: 600; font-size: 14px; color: #1c1915; margin-bottom: 4px; }
.inv-party-line { font-size: 12.5px; color: #4a4136; line-height: 1.55; }
.inv-kv { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font-size: 12.5px; margin: 0; }
.inv-kv dt { color: #8f8673; }
.inv-kv dd { color: #1c1915; margin: 0; font-family: var(--font-num); text-align: right; }
.inv-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 24px; }
.inv-table thead th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #6b6252; font-weight: 600; padding: 10px 8px; border-top: 1px solid #1c1915; border-bottom: 1px solid #1c1915; background: #faf6ef; }
.inv-table tbody td { padding: 14px 8px; border-bottom: 1px solid #ede6d7; color: #1c1915; vertical-align: top; }
.inv-table tbody tr:last-child td { border-bottom: 1px solid #1c1915; }
.inv-table .td-num { font-family: var(--font-num); text-align: right; }
.col-no { width: 32px; color: #8f8673; font-family: var(--font-num); }
.col-unit { width: 60px; color: #6b6252; }
.col-qty { width: 70px; }
.col-price { width: 90px; }
.col-vat { width: 54px; color: #6b6252; }
.col-total { width: 100px; font-weight: 600; }
.item-name { font-weight: 500; }
.item-sub { font-size: 11px; color: #8f8673; font-family: var(--font-num); margin-top: 2px; }
.inv-foot { display: grid; grid-template-columns: 1fr 300px; gap: 32px; margin-bottom: 36px; }
.inv-notes-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #8f8673; font-weight: 600; margin-bottom: 6px; }
.inv-notes-text { font-size: 12px; color: #4a4136; line-height: 1.6; }
.inv-totals { background: #faf6ef; padding: 18px 20px; border-radius: 6px; }
.inv-tot-row { display: flex; justify-content: space-between; font-size: 13px; padding: 6px 0; color: #4a4136; }
.inv-tot-row .td-num { font-family: var(--font-num); }
.inv-tot-row.grand { margin-top: 8px; padding-top: 12px; border-top: 1px solid #c9bfab; font-size: 17px; font-weight: 700; color: #1c1915; }
.inv-sign { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; padding-top: 14px; }
.inv-sign-line { border-top: 1px solid #1c1915; height: 56px; }
.inv-sign-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #8f8673; margin-top: 6px; text-align: center; font-weight: 600; }
.inv-sign-name { font-size: 13px; color: #1c1915; text-align: center; margin-top: 2px; }

@media print {
  .no-print, .side-nav, .panel-shell > div > div:first-child { display: none !important; }
  .invoice { box-shadow: none; border: none; }
  body { background: white !important; }
}
@media (max-width: 760px) {
  .invoice { padding: 24px 20px; }
  .inv-head { flex-direction: column; gap: 18px; }
  .inv-meta { text-align: left; }
  .inv-parties { grid-template-columns: 1fr; gap: 20px; }
  .inv-foot { grid-template-columns: 1fr; }
  .inv-sign { grid-template-columns: 1fr; gap: 20px; }
  .inv-table .col-unit, .inv-table .col-vat { display: none; }
}
`;
