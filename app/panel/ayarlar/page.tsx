import { redirect } from "next/navigation";
import { requireSession, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UsersSection } from "./users-section";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; e?: string }>;
}) {
  const s = await requireSession();
  const { ok, e } = await searchParams;

  const [tenant, users] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: s.tenantId } }),
    prisma.user.findMany({
      where: { tenantId: s.tenantId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    }),
  ]);

  async function updateBusiness(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const name = String(formData.get("name") || "").trim();
    if (!name) redirect("/panel/ayarlar?e=" + encodeURIComponent("Firma adı boş olamaz"));
    await prisma.tenant.update({ where: { id: ss.tenantId }, data: { name } });
    redirect("/panel/ayarlar?ok=firma");
  }

  async function updateProfile(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const name = String(formData.get("name") || "").trim();
    if (!name) redirect("/panel/ayarlar?e=" + encodeURIComponent("Ad boş olamaz"));
    await prisma.user.update({ where: { id: ss.userId }, data: { name } });
    redirect("/panel/ayarlar?ok=profil");
  }

  async function changePassword(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const current = String(formData.get("current") || "");
    const next = String(formData.get("next") || "");
    if (next.length < 6) redirect("/panel/ayarlar?e=" + encodeURIComponent("Yeni şifre en az 6 karakter olmalı"));

    const user = await prisma.user.findUnique({ where: { id: ss.userId } });
    if (!user) redirect("/panel/ayarlar?e=" + encodeURIComponent("Kullanıcı bulunamadı"));
    const ok = await verifyPassword(current, user!.passwordHash);
    if (!ok) redirect("/panel/ayarlar?e=" + encodeURIComponent("Mevcut şifre yanlış"));

    await prisma.user.update({
      where: { id: ss.userId },
      data: { passwordHash: await hashPassword(next) },
    });
    redirect("/panel/ayarlar?ok=sifre");
  }

  async function addUser(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");
    const role = String(formData.get("role") || "cashier");

    if (!name || !email || password.length < 6) {
      redirect("/panel/ayarlar?e=" + encodeURIComponent("Tüm alanlar zorunlu, şifre en az 6 karakter"));
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) redirect("/panel/ayarlar?e=" + encodeURIComponent("Bu e-posta zaten kullanımda"));

    await prisma.user.create({
      data: {
        tenantId: ss.tenantId,
        email,
        name,
        passwordHash: await hashPassword(password),
        role,
      },
    });
    redirect("/panel/ayarlar?ok=kullanici");
  }

  async function removeUser(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const id = String(formData.get("id") || "");
    if (id === ss.userId) redirect("/panel/ayarlar?e=" + encodeURIComponent("Kendini silemezsin"));
    await prisma.user.deleteMany({ where: { id, tenantId: ss.tenantId } });
    redirect("/panel/ayarlar?ok=silme");
  }

  const okMsg: Record<string, string> = {
    firma: "Firma bilgisi güncellendi",
    profil: "Profil güncellendi",
    sifre: "Şifre değiştirildi",
    kullanici: "Yeni kullanıcı eklendi",
    silme: "Kullanıcı silindi",
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">Ayarlar</div>
          <div className="page-sub">Firma bilgileri, profilin ve kullanıcılar</div>
        </div>
      </div>

      {ok && <div className="notice good">{okMsg[ok] ?? "Kaydedildi"}</div>}
      {e && <div className="notice bad">{e}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 20, marginBottom: 20 }}>
        {/* Firma */}
        <form action={updateBusiness} className="card">
          <div className="card-head"><div className="card-title">Firma</div></div>
          <div style={{ padding: 24 }}>
            <div style={{ marginBottom: 20 }}>
              <label className="label">Firma / Dükkan Adı</label>
              <input name="name" defaultValue={tenant?.name ?? ""} className="inp" />
            </div>
            <button type="submit" className="btn btn-primary">Güncelle</button>
          </div>
        </form>

        {/* Profil */}
        <form action={updateProfile} className="card">
          <div className="card-head"><div className="card-title">Profilim</div></div>
          <div style={{ padding: 24, display: "grid", gap: 16 }}>
            <div>
              <label className="label">Adın</label>
              <input name="name" defaultValue={s.name} className="inp" />
            </div>
            <div>
              <label className="label">E-posta</label>
              <input value={s.email} disabled className="inp" />
            </div>
            <div><button type="submit" className="btn btn-primary">Güncelle</button></div>
          </div>
        </form>

        {/* Şifre */}
        <form action={changePassword} className="card">
          <div className="card-head"><div className="card-title">Şifre Değiştir</div></div>
          <div style={{ padding: 24, display: "grid", gap: 16 }}>
            <div>
              <label className="label">Mevcut Şifre</label>
              <input name="current" type="password" required className="inp" />
            </div>
            <div>
              <label className="label">Yeni Şifre</label>
              <input name="next" type="password" required minLength={6} className="inp" placeholder="En az 6 karakter" />
            </div>
            <div><button type="submit" className="btn btn-primary">Şifreyi Değiştir</button></div>
          </div>
        </form>
      </div>

      <UsersSection currentUserId={s.userId} users={users} onAdd={addUser} onRemove={removeUser} />
    </div>
  );
}
