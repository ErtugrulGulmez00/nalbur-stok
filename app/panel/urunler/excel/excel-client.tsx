"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import type { ImportResult } from "./actions";

export function ExcelClient({
  onImport,
  onExport,
}: {
  onImport: (f: FormData) => Promise<ImportResult>;
  onExport: () => Promise<{ filename: string; base64: string }>;
}) {
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [exporting, setExporting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function handleImport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = inputRef.current?.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    startTransition(async () => {
      const r = await onImport(fd);
      setResult(r);
      router.refresh();
    });
  }

  async function handleExport() {
    setExporting(true);
    try {
      const { filename, base64 } = await onExport();
      const byteChars = atob(base64);
      const bytes = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
      const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="excel-grid">
      {/* IMPORT */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 6 }}>İçe Aktar</div>
        <div className="muted" style={{ fontSize: 12, marginBottom: 14 }}>
          Excel (.xlsx) veya CSV dosyasından ürün yükle. Aynı kodlu ürün varsa güncellenir.
        </div>

        <form onSubmit={handleImport}>
          <input
            ref={inputRef}
            type="file"
            name="file"
            accept=".xlsx,.xls,.csv"
            required
            className="inp"
            style={{ padding: 8 }}
          />
          <button type="submit" disabled={pending} className="btn btn-primary" style={{ marginTop: 12, width: "100%", justifyContent: "center" }}>
            {pending ? "Yükleniyor..." : "Yükle"}
          </button>
        </form>

        {result && (
          <div style={{ marginTop: 16, padding: 12, background: "var(--surface-2)", borderRadius: 6, fontSize: 13 }}>
            <div><b>{result.added}</b> yeni ürün eklendi</div>
            <div><b>{result.updated}</b> ürün güncellendi</div>
            {result.skipped > 0 && <div className="muted">{result.skipped} satır atlandı</div>}
            {result.errors.length > 0 && (
              <div style={{ marginTop: 8, color: "var(--bad)" }}>
                <b>Hatalar:</b>
                <ul style={{ margin: "4px 0 0 16px" }}>
                  {result.errors.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: 16, padding: 12, border: "1px dashed var(--line-strong)", borderRadius: 6, fontSize: 12 }}>
          <div style={{ fontWeight: 500, marginBottom: 6 }}>Beklenen sütunlar:</div>
          <div style={{ fontFamily: "var(--font-num)", fontSize: 11, color: "var(--fg-mute)", lineHeight: 1.6 }}>
            Kod · Ürün · Kategori · Birim · Alış · Satış · Stok · Min Stok · KDV
          </div>
          <div style={{ fontSize: 11, color: "var(--fg-dim)", marginTop: 6 }}>
            Küçük/büyük harf fark etmez. Eksik sütunlar boş sayılır. Kategori yoksa otomatik oluşturulur.
          </div>
        </div>
      </div>

      {/* EXPORT */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 6 }}>Dışa Aktar</div>
        <div className="muted" style={{ fontSize: 12, marginBottom: 14 }}>
          Tüm ürünleri Excel dosyası olarak indir. Yedek almak veya muhasebeciye göndermek için.
        </div>

        <button
          onClick={handleExport}
          disabled={exporting}
          className="btn btn-primary"
          style={{ width: "100%", justifyContent: "center" }}
        >
          {exporting ? "Hazırlanıyor..." : "Excel İndir"}
        </button>

        <div style={{ marginTop: 16, padding: 12, border: "1px dashed var(--line-strong)", borderRadius: 6, fontSize: 12 }}>
          <div style={{ fontWeight: 500, marginBottom: 6 }}>İpucu</div>
          <div className="muted" style={{ fontSize: 11, lineHeight: 1.6 }}>
            Dışa aktardığın dosyayı düzenleyip yeniden yükleyebilirsin. Toplu fiyat zammı için en pratik yol.
          </div>
        </div>
      </div>
      <style>{`
        @media (max-width: 760px) { .excel-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  );
}
