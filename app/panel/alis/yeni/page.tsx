import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PurchaseClient } from "./purchase-client";
import { createPurchase } from "../actions";

export default async function NewPurchasePage() {
  const s = await requireSession();
  const [products, parties] = await Promise.all([
    prisma.product.findMany({ where: { tenantId: s.tenantId }, orderBy: { name: "asc" } }),
    prisma.party.findMany({
      where: { tenantId: s.tenantId, OR: [{ kind: "supplier" }, { kind: "both" }] },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Yeni Alış Faturası</div>
          <div className="page-sub"><Link href="/panel/alis" style={{ color: "var(--fg-mute)" }}>← Alışlara dön</Link></div>
        </div>
      </div>

      <PurchaseClient
        products={products.map((p) => ({ id: p.id, code: p.code, name: p.name, purchasePrice: p.purchasePrice, unit: p.unit, vatRate: p.vatRate }))}
        parties={parties.map((p) => ({ id: p.id, name: p.name, balance: p.balance }))}
        onSubmit={createPurchase}
      />
    </div>
  );
}
