"use client";

import { useState, useTransition } from "react";
import type { CountItemInput } from "./actions";

type P = { id: string; code: string; name: string; unit: string; expected: number };

export function SayimClient({
  title,
  products,
  onSave,
}: {
  title: string;
  products: P[];
  onSave: (i: { note?: string; items: CountItemInput[] }) => Promise<void>;
}) {
  const [counts, setCounts] = useState<Record<string, string>>(
    () => Object.fromEntries(products.map((p) => [p.id, ""]))
  );
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function setCount(id: string, v: string) {
    setCounts((c) => ({ ...c, [id]: v }));
  }
  function fillAsExpected(id: string, expected: number) {
    setCounts((c) => ({ ...c, [id]: String(expected) }));
  }

  const filled = products.filter((p) => counts[p.id] !== "" && !isNaN(Number(counts[p.id])));
  const totalDiff = filled.reduce((a, p) => a + (Number(counts[p.id]) - p.expected), 0);
  const diffCount = filled.filter((p) => Number(counts[p.id]) !== p.expected).length;

  function save() {
    setError(null);
    if (filled.length === 0) { setError("Hiçbir ürün sayılmamış"); return; }
    startTransition(async () => {
      try {
        await onSave({
          note: note || undefined,
          items: filled.map((p) => ({
            productId: p.id,
            expected: p.expected,
            counted: Number(counts[p.id]),
          })),
        });
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Hata");
      }
    });
  }

  if (products.length === 0) {
    return (
      <div className="card">
        <div className="empty">
          <div className="empty-title">Bu rafta ürün yok</div>
          <div className="empty-sub">Ürün ekle veya başka rafı say</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-head">
          <div>
            <div className="card-title">{title}</div>
            <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
              {products.length} ürün · {filled.length} sayıldı · {diffCount} farklı · {totalDiff > 0 ? "+" : ""}{totalDiff} net fark
            </div>
          </div>
          <button onClick={save} disabled={pending || filled.length === 0} className="btn btn-primary btn-lg">
            {pending ? "Kaydediliyor..." : `✓ Sayımı Tamamla (${filled.length})`}
          </button>
        </div>

        {error && <div className="notice bad" style={{ margin: 20 }}>{error}</div>}

        <div style={{ padding: 20, borderBottom: "1px solid var(--line)", background: "var(--surface-2)" }}>
          <label className="label">Not (opsiyonel)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} className="inp" placeholder="Örn: Ayın 1'i envanter sayımı" />
        </div>

        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Kod</th>
                <th>Ürün</th>
                <th className="td-num">Sistemde</th>
                <th style={{ width: 160 }}>Sayılan</th>
                <th className="td-num">Fark</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const v = counts[p.id];
                const n = v === "" ? null : Number(v);
                const diff = n === null || isNaN(n) ? null : n - p.expected;
                return (
                  <tr key={p.id}>
                    <td className="num" style={{ color: "var(--accent)", fontWeight: 700 }}>{p.code}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.name}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{p.unit}</div>
                    </td>
                    <td className="td-num muted">{p.expected}</td>
                    <td>
                      <input
                        type="number"
                        step="0.01"
                        value={v}
                        onChange={(e) => setCount(p.id, e.target.value)}
                        className="inp"
                        placeholder="—"
                        style={{
                          padding: "10px 14px",
                          minHeight: 44,
                          fontSize: 16,
                          fontFamily: "var(--font-num)",
                          fontWeight: 600,
                          textAlign: "right",
                          borderColor: diff !== null && diff !== 0 ? (diff > 0 ? "var(--good)" : "var(--bad)") : undefined,
                        }}
                      />
                    </td>
                    <td className="td-num">
                      {diff === null ? (
                        <button
                          onClick={() => fillAsExpected(p.id, p.expected)}
                          className="btn btn-sm"
                          style={{ padding: "4px 10px", minHeight: 32, fontSize: 12 }}
                        >
                          Doğru
                        </button>
                      ) : diff === 0 ? (
                        <span className="pill good">✓ Tam</span>
                      ) : (
                        <span className={"pill " + (diff > 0 ? "good" : "bad")}>
                          {diff > 0 ? "+" : ""}{diff}
                        </span>
                      )}
                    </td>
                    <td></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
