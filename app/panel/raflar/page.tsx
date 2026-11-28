import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ShelvesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; e?: string }>;
}) {
  const s = await requireSession();
  const { ok, e } = await searchParams;

  const shelves = await prisma.shelf.findMany({
    where: { tenantId: s.tenantId },
    include: { _count: { select: { products: true } } },
    orderBy: [{ area: "asc" }, { code: "asc" }],
  });

  // Group by area
  const grouped = new Map<string, typeof shelves>();
  for (const sh of shelves) {
    const area = sh.area || "Gruplanmamış";
    if (!grouped.has(area)) grouped.set(area, []);
    grouped.get(area)!.push(sh);
  }

  async function addShelf(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const code = String(formData.get("code") || "").trim().toUpperCase();
    const name = String(formData.get("name") || "").trim() || null;
    const area = String(formData.get("area") || "").trim() || null;
    if (!code) redirect("/panel/raflar?e=" + encodeURIComponent("Raf kodu zorunlu"));

    try {
      await prisma.shelf.create({
        data: { tenantId: ss.tenantId, code, name, area },
      });
    } catch {
      redirect("/panel/raflar?e=" + encodeURIComponent("Bu kod zaten kullanılıyor"));
    }
    redirect("/panel/raflar?ok=1");
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Raflar</div>
          <div className="page-sub">{shelves.length} raf tanımlı — koridor/dolap/vitrin konumları</div>
        </div>
      </div>

      {ok && <div className="notice good">✓ Raf eklendi</div>}
      {e && <div className="notice bad">{e}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 24 }} className="raflar-grid">
        <div style={{ display: "grid", gap: 20 }}>
          {shelves.length === 0 ? (
            <div className="card">
              <div className="empty">
                <div className="empty-title">Henüz raf tanımlı değil</div>
                <div className="empty-sub">Sağdaki formdan ilk rafı ekle (örn: A-1, A-2, B-1...)</div>
              </div>
            </div>
          ) : (
            [...grouped.entries()].map(([area, items]) => (
              <div key={area} className="card">
                <div className="card-head">
                  <div className="card-title">{area}</div>
                  <span className="muted" style={{ fontSize: 13 }}>{items.length} raf</span>
                </div>
                <div style={{ padding: 20, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
                  {items.map((sh) => (
                    <Link
                      key={sh.id}
                      href={`/panel/raflar/${sh.id}`}
                      style={{
                        padding: 16,
                        background: "var(--surface-2)",
                        border: "1.5px solid var(--line)",
                        borderRadius: 12,
                        textDecoration: "none",
                        color: "var(--fg)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                        transition: "all 0.12s",
                      }}
                      className="raf-card"
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontFamily: "var(--font-num)", fontWeight: 700, fontSize: 16, color: "var(--accent)" }}>
                          {sh.code}
                        </span>
                        <span className="pill neutral">{sh._count.products} ürün</span>
                      </div>
                      {sh.name && <div style={{ fontSize: 14, color: "var(--fg-mute)" }}>{sh.name}</div>}
                    </Link>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <form action={addShelf} className="card" style={{ alignSelf: "start" }}>
          <div className="card-head"><div className="card-title">Yeni Raf</div></div>
          <div style={{ padding: 20, display: "grid", gap: 16 }}>
            <div>
              <label className="label">Raf Kodu *</label>
              <input name="code" required className="inp" placeholder="A-3" autoCapitalize="characters" style={{ fontFamily: "var(--font-num)", fontWeight: 700 }} />
            </div>
            <div>
              <label className="label">Açıklama</label>
              <input name="name" className="inp" placeholder="Vidalar (kendinden delmeli)" />
            </div>
            <div>
              <label className="label">Bölge / Koridor</label>
              <input name="area" className="inp" placeholder="A Koridoru" list="area-list" />
              <datalist id="area-list">
                {[...new Set(shelves.map((sh) => sh.area).filter(Boolean))].map((a) => (
                  <option key={a!} value={a!} />
                ))}
              </datalist>
              <div style={{ fontSize: 12, color: "var(--fg-dim)", marginTop: 6 }}>
                Aynı bölgedeki raflar birlikte gruplanır
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-block">+ Rafı Ekle</button>
          </div>
        </form>
      </div>

      <style>{`
        .raf-card:hover {
          border-color: var(--accent) !important;
          transform: translateY(-2px);
          box-shadow: var(--shadow-sm);
        }
        @media (max-width: 960px) {
          .raflar-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
