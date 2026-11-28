import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Sidebar } from "./sidebar";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/giris");

  // Firma adı DB'den canlı çekilir — ayarlardan değiştirilince anında yansır
  // Hata olursa session'dakini kullan (cold start / ağ sorununda sayfayı çöktürme)
  let businessName = s.businessName;
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: s.tenantId },
      select: { name: true },
    });
    if (tenant?.name) businessName = tenant.name;
  } catch {
    // keep session name
  }

  return (
    <div className="panel-shell">
      <Sidebar businessName={businessName} />
      <div className="panel-main">
        <div className="topbar">
          <div className="topbar-biz">{businessName}</div>
          <div className="topbar-right">
            <div className="user-chip">
              <div className="user-avatar">{s.name.slice(0, 2).toUpperCase()}</div>
              <div className="user-name">{s.name}</div>
            </div>
            <form action="/cikis" method="post">
              <button type="submit" className="btn btn-sm">Çıkış</button>
            </form>
          </div>
        </div>
        <div className="panel-content">{children}</div>
      </div>
    </div>
  );
}
