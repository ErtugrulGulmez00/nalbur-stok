import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { ExcelClient } from "./excel-client";
import { importProducts, exportProducts } from "./actions";

export default async function ExcelPage() {
  await requireSession();

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Excel ile Aktarım</div>
          <div className="page-sub"><Link href="/panel/urunler" style={{ color: "var(--fg-mute)" }}>← Ürünlere dön</Link></div>
        </div>
      </div>

      <ExcelClient onImport={importProducts} onExport={exportProducts} />
    </div>
  );
}
