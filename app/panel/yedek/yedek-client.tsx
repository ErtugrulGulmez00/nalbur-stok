"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import type { RestoreResult } from "./actions";

export function YedekClient({
  onExport,
  onRestore,
}: {
  onExport: () => Promise<{ filename: string; data: string }>;
  onRestore: (f: FormData) => Promise<RestoreResult>;
}) {
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<RestoreResult | null>(null);
  const [confirming, setConfirming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function doExport() {
    setExporting(true);
    try {
      const { filename, data } = await onExport();
      const blob = new Blob([data], { type: "application/json" });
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

  function startRestore(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = inputRef.current?.files?.[0];
    if (!file) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    startTransition(async () => {
      const r = await onRestore(fd);
      setResult(r);
      setConfirming(false);
      if (r.ok) router.refresh();
    });
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* EXPORT */}
      <div className="card" style={{ padding: 24 }}>
        <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>⬇️ Yedek İndir</div>
        <div className="muted" style={{ fontSize: 14, marginBottom: 16 }}>
          Tüm ürünlerin, carilerin, satışların ve ayarların tek bir dosyada iner (.json).
          Bu dosyayı güvenli bir yere kaydet.
        </div>
        <button onClick={doExport} disabled={exporting} className="btn btn-primary btn-block">
          {exporting ? "Hazırlanıyor..." : "💾 Yedek İndir"}
        </button>
      </div>

      {/* RESTORE */}
      <div className="card" style={{ padding: 24 }}>
        <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>⬆️ Yedek Yükle</div>
        <div className="muted" style={{ fontSize: 14, marginBottom: 16 }}>
          Daha önce indirdiğin yedek dosyasını (.json) seç ve geri yükle.
        </div>

        <form onSubmit={startRestore}>
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            required
            className="inp"
            style={{ padding: 10, marginBottom: 14 }}
            onChange={() => { setConfirming(false); setResult(null); }}
          />

          {confirming && !result && (
            <div className="notice bad" style={{ marginBottom: 14 }}>
              <div>
                <b>Dikkat!</b> Yükleyince mevcut tüm verilerin silinip dosyadakiyle değişecek.
                Tekrar &quot;Yedek Yükle&quot;ye bas, onaylıyorum.
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="btn btn-block"
            style={{
              background: confirming ? "var(--bad)" : "var(--surface)",
              color: confirming ? "#fff" : "var(--fg)",
              borderColor: confirming ? "var(--bad)" : "var(--line)",
            }}
          >
            {pending ? "Yükleniyor..." : confirming ? "⚠️ Evet, Yedeği Yükle" : "Yedek Yükle"}
          </button>
        </form>

        {result && (
          <div
            className={"notice " + (result.ok ? "good" : "bad")}
            style={{ marginTop: 14, marginBottom: 0 }}
          >
            <div>
              <div>{result.message}</div>
              {result.counts && (
                <div style={{ fontSize: 13, marginTop: 6, color: "inherit", opacity: 0.85 }}>
                  {Object.entries(result.counts).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
