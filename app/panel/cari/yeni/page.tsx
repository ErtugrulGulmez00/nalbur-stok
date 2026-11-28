import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NewPartyPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  await requireSession();
  const { kind } = await searchParams;

  async function save(formData: FormData) {
    "use server";
    const s = await requireSession();
    const data = {
      tenantId: s.tenantId,
      kind: String(formData.get("kind") || "customer"),
      name: String(formData.get("name") || "").trim(),
      phone: String(formData.get("phone") || "") || null,
      taxNumber: String(formData.get("taxNumber") || "") || null,
      address: String(formData.get("address") || "") || null,
    };
    if (!data.name) redirect("/panel/cari/yeni?e=1");
    await prisma.party.create({ data });
    redirect("/panel/cari");
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Yeni Cari</div>
          <div className="page-sub"><Link href="/panel/cari" style={{ color: "var(--fg-mute)" }}>← Cari hesaba dön</Link></div>
        </div>
      </div>

      <form action={save} className="card" style={{ padding: 20, maxWidth: 580 }}>
        <div style={{ marginBottom: 14 }}>
          <label className="label">Tür *</label>
          <select name="kind" defaultValue={kind ?? "customer"} className="inp">
            <option value="customer">Müşteri</option>
            <option value="supplier">Tedarikçi</option>
            <option value="both">İkisi (hem alıyor hem satıyor)</option>
          </select>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label className="label">Ad / Firma Adı *</label>
          <input name="name" required className="inp" placeholder="Karaca İnşaat Ltd." />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label className="label">Telefon</label>
            <input name="phone" className="inp" placeholder="05XX XXX XX XX" />
          </div>
          <div>
            <label className="label">Vergi No / TC</label>
            <input name="taxNumber" className="inp" />
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label className="label">Adres</label>
          <textarea name="address" className="inp" rows={3} />
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="submit" className="btn btn-primary">Kaydet</button>
          <Link href="/panel/cari" className="btn">İptal</Link>
        </div>
      </form>
    </div>
  );
}
