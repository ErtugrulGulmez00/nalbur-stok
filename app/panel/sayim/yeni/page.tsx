import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SayimClient } from "./sayim-client";
import { saveCount } from "./actions";

export default async function NewSayimPage({
  searchParams,
}: {
  searchParams: Promise<{ raf?: string }>;
}) {
  const s = await requireSession();
  const { raf } = await searchParams;

  const shelves = await prisma.shelf.findMany({
    where: { tenantId: s.tenantId },
    orderBy: [{ area: "asc" }, { code: "asc" }],
  });

  let products: Awaited<ReturnType<typeof prisma.product.findMany>> = [];
  let selectedShelf: typeof shelves[number] | null = null;

  if (raf) {
    selectedShelf = shelves.find((sh) => sh.id === raf) ?? null;
    if (selectedShelf) {
      products = await prisma.product.findMany({
        where: { tenantId: s.tenantId, shelfId: raf },
        orderBy: { name: "asc" },
      });
    }
  } else if (raf === "all") {
    products = await prisma.product.findMany({
      where: { tenantId: s.tenantId },
      orderBy: { name: "asc" },
    });
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Yeni Sayım</div>
          <div className="page-sub">
            <Link href="/panel/sayim" style={{ color: "var(--fg-mute)" }}>← Sayımlar</Link>
          </div>
        </div>
      </div>

      {!raf ? (
        <div className="card">
          <div className="card-head"><div className="card-title">Hangi rafı sayacaksın?</div></div>
          <div style={{ padding: 24 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
              <Link
                href="/panel/sayim/yeni?raf=all"
                style={{
                  padding: 20, background: "var(--accent-soft)", border: "2px solid var(--accent)",
                  borderRadius: 12, textDecoration: "none", color: "var(--accent)",
                  display: "flex", flexDirection: "column", gap: 4,
                }}
              >
                <div style={{ fontSize: 18, fontWeight: 700 }}>🌐 Tüm Ürünler</div>
                <div style={{ fontSize: 13 }}>Rafsız olanlar dahil</div>
              </Link>
              {shelves.length === 0 && (
                <div className="muted" style={{ padding: 20, gridColumn: "1/-1", textAlign: "center" }}>
                  Henüz raf tanımlı değil. <Link href="/panel/raflar" style={{ color: "var(--accent)" }}>Raf ekle</Link>
                </div>
              )}
              {shelves.map((sh) => (
                <Link
                  key={sh.id}
                  href={`/panel/sayim/yeni?raf=${sh.id}`}
                  style={{
                    padding: 20, background: "var(--surface-2)", border: "2px solid var(--line)",
                    borderRadius: 12, textDecoration: "none", color: "var(--fg)",
                    display: "flex", flexDirection: "column", gap: 4,
                  }}
                  className="raf-pick"
                >
                  <div style={{ fontFamily: "var(--font-num)", fontWeight: 700, fontSize: 18, color: "var(--accent)" }}>
                    📍 {sh.code}
                  </div>
                  {sh.name && <div style={{ fontSize: 13, color: "var(--fg-mute)" }}>{sh.name}</div>}
                  {sh.area && <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{sh.area}</div>}
                </Link>
              ))}
            </div>
          </div>
          <style>{`
            .raf-pick:hover { border-color: var(--accent) !important; }
          `}</style>
        </div>
      ) : (
        <SayimClient
          title={selectedShelf ? `📍 ${selectedShelf.code}${selectedShelf.name ? " — " + selectedShelf.name : ""}` : "🌐 Tüm Ürünler"}
          products={products.map((p) => ({
            id: p.id,
            code: p.code,
            name: p.name,
            unit: p.unit,
            expected: p.stock,
          }))}
          onSave={saveCount}
        />
      )}
    </div>
  );
}
