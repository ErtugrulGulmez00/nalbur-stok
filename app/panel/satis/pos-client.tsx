"use client";

import { useState, useMemo, useTransition } from "react";
import type { NewSaleInput } from "./actions";

type Product = {
  id: string;
  code: string;
  name: string;
  salePrice: number;
  stock: number;
  unit: string;
  vatRate: number;
  shelfCode: string | null;
};

type Party = { id: string; name: string; balance: number };

type CartItem = {
  product: Product;
  quantity: number;
  unitPrice: number;
};

export function POSClient({
  products,
  parties,
  onSubmit,
}: {
  products: Product[];
  parties: Party[];
  onSubmit: (i: NewSaleInput) => Promise<void>;
}) {
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [partyId, setPartyId] = useState<string | null>(null);
  const [payment, setPayment] = useState<"cash" | "card" | "credit">("cash");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!q.trim()) return products.slice(0, 8);
    const needle = q.toLocaleLowerCase("tr");
    return products.filter(
      (p) =>
        p.name.toLocaleLowerCase("tr").includes(needle) ||
        p.code.toLocaleLowerCase("tr").includes(needle)
    ).slice(0, 12);
  }, [q, products]);

  function addToCart(p: Product) {
    setCart((c) => {
      const idx = c.findIndex((i) => i.product.id === p.id);
      if (idx >= 0) {
        const copy = [...c];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...c, { product: p, quantity: 1, unitPrice: p.salePrice }];
    });
  }

  function updateQty(id: string, qty: number) {
    setCart((c) => c.map((i) => (i.product.id === id ? { ...i, quantity: qty } : i)));
  }
  function updatePrice(id: string, price: number) {
    setCart((c) => c.map((i) => (i.product.id === id ? { ...i, unitPrice: price } : i)));
  }
  function remove(id: string) {
    setCart((c) => c.filter((i) => i.product.id !== id));
  }

  const subtotal = cart.reduce((a, b) => a + b.quantity * b.unitPrice, 0);
  const vatTotal = cart.reduce((a, b) => a + (b.quantity * b.unitPrice * b.product.vatRate) / 100, 0);
  const total = subtotal + vatTotal;

  const selectedParty = partyId ? parties.find((p) => p.id === partyId) : null;

  function finish() {
    setError(null);
    if (cart.length === 0) { setError("Sepet boş"); return; }
    if (payment === "credit" && !partyId) { setError("Veresiye için müşteri seçmelisin"); return; }
    startTransition(async () => {
      try {
        await onSubmit({
          partyId,
          paymentMethod: payment,
          items: cart.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            vatRate: i.product.vatRate,
          })),
        });
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Hata");
      }
    });
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 16 }} className="pos-grid">
      {/* LEFT: product search + list */}
      <div>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ürün adı veya kısa kod ara…"
          className="inp"
          style={{ fontSize: 15, padding: "12px 14px", marginBottom: 12 }}
        />

        {products.length === 0 ? (
          <div className="card" style={{ padding: 40, textAlign: "center", color: "var(--fg-mute)" }}>
            <div style={{ fontWeight: 500, marginBottom: 6 }}>Henüz ürün yok</div>
            <div style={{ fontSize: 13, marginBottom: 14 }}>Satış yapabilmek için önce ürün eklemelisin</div>
            <a href="/panel/urunler/yeni" className="btn btn-primary">+ Yeni Ürün Ekle</a>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
            {filtered.map((p) => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                className="card"
                style={{
                  padding: "10px 12px", textAlign: "left", cursor: "pointer",
                  border: "1px solid var(--line)", background: "var(--surface)",
                  fontFamily: "inherit", color: "var(--fg)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <span style={{ fontFamily: "var(--font-num)", fontSize: 11, color: "var(--accent)", fontWeight: 700 }}>{p.code}</span>
                  {p.shelfCode && (
                    <span style={{
                      fontFamily: "var(--font-num)", fontSize: 10, fontWeight: 700,
                      background: "var(--accent-soft)", color: "var(--accent)",
                      padding: "2px 7px", borderRadius: 10,
                    }}>
                      📍 {p.shelfCode}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 13, marginTop: 4, fontWeight: 500, lineHeight: 1.3 }}>{p.name}</div>
                <div style={{ fontFamily: "var(--font-num)", fontSize: 11, color: "var(--fg-mute)", marginTop: 6, display: "flex", justifyContent: "space-between" }}>
                  <span>{p.salePrice.toFixed(2)} ₺ / {p.unit}</span>
                  <span style={{ color: p.stock <= 0 ? "var(--bad)" : "var(--fg-mute)" }}>stok: {p.stock}</span>
                </div>
              </button>
            ))}
            {filtered.length === 0 && (
              <div style={{ gridColumn: "1 / -1", padding: 20, textAlign: "center", color: "var(--fg-mute)", fontSize: 13 }}>
                Eşleşen ürün yok
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT: cart */}
      <div className="card" style={{ display: "flex", flexDirection: "column", minHeight: 460 }}>
        <div className="card-head">
          <div className="card-title">Sepet</div>
          <span className="muted" style={{ fontSize: 12 }}>{cart.length} kalem</span>
        </div>

        <div style={{ padding: 12, borderBottom: "1px solid var(--line)", background: "var(--surface-2)" }}>
          <select
            value={partyId ?? ""}
            onChange={(e) => setPartyId(e.target.value || null)}
            className="inp"
            style={{ background: "var(--surface)" }}
          >
            <option value="">Peşin Müşteri</option>
            {parties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.balance > 0 ? `(borç ${p.balance.toFixed(0)} ₺)` : ""}
              </option>
            ))}
          </select>
          {selectedParty && selectedParty.balance > 0 && (
            <div style={{ fontSize: 11, color: "var(--bad)", marginTop: 4 }}>
              Mevcut borç: {selectedParty.balance.toFixed(2)} ₺
            </div>
          )}
        </div>

        <div style={{ flex: 1, overflowY: "auto", maxHeight: 320 }}>
          {cart.length === 0 ? (
            <div style={{ padding: 30, textAlign: "center", color: "var(--fg-mute)", fontSize: 13 }}>
              Soldan ürün ekle
            </div>
          ) : (
            cart.map((i) => (
              <div
                key={i.product.id}
                style={{
                  padding: 12, borderBottom: "1px solid var(--line)",
                  display: "grid", gridTemplateColumns: "1fr auto", gap: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{i.product.name}</div>
                  <div style={{ display: "flex", gap: 6, marginTop: 6, alignItems: "center" }}>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={i.quantity}
                      onChange={(e) => updateQty(i.product.id, Number(e.target.value))}
                      className="inp"
                      style={{ width: 70, padding: "4px 8px", fontSize: 12 }}
                    />
                    <span style={{ fontSize: 11, color: "var(--fg-mute)" }}>×</span>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={i.unitPrice}
                      onChange={(e) => updatePrice(i.product.id, Number(e.target.value))}
                      className="inp"
                      style={{ width: 80, padding: "4px 8px", fontSize: 12 }}
                    />
                    <span style={{ fontSize: 11, color: "var(--fg-mute)" }}>₺</span>
                    <button
                      onClick={() => remove(i.product.id)}
                      style={{
                        marginLeft: "auto", background: "none", border: "none",
                        color: "var(--bad)", cursor: "pointer", fontSize: 12,
                      }}
                    >
                      sil
                    </button>
                  </div>
                </div>
                <div style={{ fontFamily: "var(--font-num)", fontWeight: 500, textAlign: "right", minWidth: 70 }}>
                  {(i.quantity * i.unitPrice * (1 + i.product.vatRate / 100)).toFixed(2)}
                </div>
              </div>
            ))
          )}
        </div>

        <div style={{ borderTop: "1px solid var(--line-strong)", padding: "14px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "3px 0", fontFamily: "var(--font-num)" }}>
            <span className="muted">Ara toplam</span><span>{subtotal.toFixed(2)} ₺</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "3px 0", fontFamily: "var(--font-num)" }}>
            <span className="muted">KDV</span><span>{vatTotal.toFixed(2)} ₺</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 700, paddingTop: 8, marginTop: 6, borderTop: "1px solid var(--line)", fontFamily: "var(--font-num)" }}>
            <span>Toplam</span><span>{total.toFixed(2)} ₺</span>
          </div>

          <div style={{ display: "flex", gap: 6, margin: "12px 0" }}>
            {(["cash", "card", "credit"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setPayment(m)}
                style={{
                  flex: 1, padding: 8, border: "1px solid",
                  borderColor: payment === m ? "var(--accent)" : "var(--line)",
                  background: payment === m ? "var(--accent-soft)" : "var(--surface)",
                  color: payment === m ? "var(--accent)" : "var(--fg-mute)",
                  borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 500,
                  fontFamily: "inherit",
                }}
              >
                {m === "cash" ? "Nakit" : m === "card" ? "Kart" : "Veresiye"}
              </button>
            ))}
          </div>

          {error && (
            <div style={{ padding: 8, background: "var(--bad-soft)", color: "var(--bad)", borderRadius: 4, fontSize: 12, marginBottom: 8 }}>
              {error}
            </div>
          )}

          <button
            onClick={finish}
            disabled={pending || cart.length === 0}
            className="btn btn-primary"
            style={{ width: "100%", justifyContent: "center", padding: 11, opacity: pending || cart.length === 0 ? 0.6 : 1 }}
          >
            {pending ? "Kaydediliyor..." : "Satışı Tamamla"}
          </button>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .pos-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
