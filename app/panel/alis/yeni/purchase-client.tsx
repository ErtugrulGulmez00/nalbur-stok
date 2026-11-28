"use client";

import { useState, useTransition } from "react";
import type { NewPurchaseInput } from "../actions";

type Product = { id: string; code: string; name: string; purchasePrice: number; unit: string; vatRate: number };
type Party = { id: string; name: string; balance: number };

type Line = { productId: string; quantity: number; unitPrice: number; vatRate: number };

export function PurchaseClient({
  products,
  parties,
  onSubmit,
}: {
  products: Product[];
  parties: Party[];
  onSubmit: (i: NewPurchaseInput) => Promise<void>;
}) {
  const [partyId, setPartyId] = useState<string>("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [payment, setPayment] = useState<"cash" | "bank" | "credit">("credit");
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const subtotal = lines.reduce((a, l) => a + l.quantity * l.unitPrice, 0);
  const vatTotal = lines.reduce((a, l) => a + (l.quantity * l.unitPrice * l.vatRate) / 100, 0);
  const total = subtotal + vatTotal;

  function addLine() {
    const first = products[0];
    if (!first) return;
    setLines((l) => [...l, { productId: first.id, quantity: 1, unitPrice: first.purchasePrice, vatRate: first.vatRate }]);
  }
  function updateLine(idx: number, patch: Partial<Line>) {
    setLines((l) => l.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
  }
  function removeLine(idx: number) {
    setLines((l) => l.filter((_, i) => i !== idx));
  }

  function save() {
    setError(null);
    if (!partyId) { setError("Tedarikçi seç"); return; }
    if (lines.length === 0) { setError("En az bir kalem ekle"); return; }
    startTransition(async () => {
      try {
        await onSubmit({ partyId, invoiceNo: invoiceNo || undefined, paymentMethod: payment, items: lines });
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Hata");
      }
    });
  }

  if (products.length === 0) {
    return (
      <div className="card" style={{ padding: 40, textAlign: "center" }}>
        <div style={{ fontWeight: 500, marginBottom: 6 }}>Önce ürün eklemelisin</div>
        <div style={{ fontSize: 13, color: "var(--fg-mute)", marginBottom: 14 }}>
          Alış kaydedebilmen için sistemde en az bir ürün olmalı
        </div>
        <a href="/panel/urunler/yeni" className="btn btn-primary">+ Yeni Ürün Ekle</a>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16 }} className="purchase-grid">
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: "grid", gap: 12 }}>
            <div>
              <label className="label">Tedarikçi *</label>
              <select value={partyId} onChange={(e) => setPartyId(e.target.value)} className="inp">
                <option value="">— Seç —</option>
                {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              {parties.length === 0 && (
                <div style={{ fontSize: 11, color: "var(--fg-mute)", marginTop: 4 }}>
                  Tedarikçi yok. <a href="/panel/cari/yeni?kind=supplier" style={{ color: "var(--accent)" }}>Yeni ekle</a>
                </div>
              )}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label className="label">Tedarikçi Fatura No</label>
                <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="inp" />
              </div>
              <div>
                <label className="label">Ödeme</label>
                <select value={payment} onChange={(e) => setPayment(e.target.value as "cash" | "bank" | "credit")} className="inp">
                  <option value="credit">Vadeli (cariye borç)</option>
                  <option value="cash">Nakit (kasadan)</option>
                  <option value="bank">Havale (bankadan)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--font-num)", padding: "3px 0" }}><span className="muted" style={{ fontFamily: "inherit" }}>Ara toplam</span><span>{subtotal.toFixed(2)} ₺</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--font-num)", padding: "3px 0" }}><span className="muted" style={{ fontFamily: "inherit" }}>KDV</span><span>{vatTotal.toFixed(2)} ₺</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 700, paddingTop: 8, marginTop: 6, borderTop: "1px solid var(--line)", fontFamily: "var(--font-num)" }}><span>Toplam</span><span>{total.toFixed(2)} ₺</span></div>

          {error && (
            <div style={{ padding: 10, background: "var(--bad-soft)", color: "var(--bad)", borderRadius: 4, fontSize: 12, margin: "10px 0" }}>{error}</div>
          )}

          <button onClick={save} disabled={pending} className="btn btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 12, padding: 11 }}>
            {pending ? "Kaydediliyor..." : "Faturayı Kaydet"}
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div className="card-title">Kalemler</div>
          <button onClick={addLine} className="btn">+ Satır Ekle</button>
        </div>
        <div className="table-wrap">
          {lines.length === 0 ? (
            <div style={{ padding: 30, textAlign: "center", color: "var(--fg-mute)", fontSize: 13 }}>
              &quot;+ Satır Ekle&quot; ile başla
            </div>
          ) : (
            <table className="data">
              <thead>
                <tr>
                  <th>Ürün</th>
                  <th style={{ width: 90 }}>Miktar</th>
                  <th style={{ width: 110 }}>Birim Fiyat</th>
                  <th style={{ width: 70 }}>KDV %</th>
                  <th className="td-num">Tutar</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l, idx) => {
                  const p = products.find((x) => x.id === l.productId);
                  const lineTotal = l.quantity * l.unitPrice * (1 + l.vatRate / 100);
                  return (
                    <tr key={idx}>
                      <td>
                        <select
                          value={l.productId}
                          onChange={(e) => {
                            const prod = products.find((x) => x.id === e.target.value);
                            updateLine(idx, { productId: e.target.value, unitPrice: prod?.purchasePrice ?? l.unitPrice, vatRate: prod?.vatRate ?? l.vatRate });
                          }}
                          className="inp"
                        >
                          {products.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.code})</option>)}
                        </select>
                        {p && <div style={{ fontSize: 11, color: "var(--fg-mute)", marginTop: 2 }}>Birim: {p.unit}</div>}
                      </td>
                      <td><input type="number" step="0.01" value={l.quantity} onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })} className="inp" style={{ padding: "6px 10px" }} /></td>
                      <td><input type="number" step="0.01" value={l.unitPrice} onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) })} className="inp" style={{ padding: "6px 10px" }} /></td>
                      <td><input type="number" value={l.vatRate} onChange={(e) => updateLine(idx, { vatRate: Number(e.target.value) })} className="inp" style={{ padding: "6px 10px" }} /></td>
                      <td className="td-num">{lineTotal.toFixed(2)}</td>
                      <td><button onClick={() => removeLine(idx)} style={{ background: "none", border: "none", color: "var(--bad)", cursor: "pointer" }}>sil</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) { .purchase-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  );
}
