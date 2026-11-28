import Link from "next/link";
import { redirect } from "next/navigation";
import { signup, getSession } from "@/lib/auth";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string }>;
}) {
  const s = await getSession();
  if (s) redirect("/panel");
  const { e } = await searchParams;

  async function doSignup(formData: FormData) {
    "use server";
    const businessName = String(formData.get("businessName") || "").trim();
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");

    if (!businessName || !name || !email || password.length < 6) {
      redirect("/kayit?e=" + encodeURIComponent("Tüm alanlar zorunlu, şifre en az 6 karakter"));
    }

    try {
      await signup({ businessName, name, email, password });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Hata";
      redirect("/kayit?e=" + encodeURIComponent(msg));
    }
    redirect("/panel");
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-mark">N</div>
          <div>
            <div className="auth-title">Hesap Oluştur</div>
            <div className="auth-sub">30 saniyede kur, hemen başla</div>
          </div>
        </div>

        {e && <div className="notice bad">{e}</div>}

        <form action={doSignup} style={{ display: "grid", gap: 16 }}>
          <div>
            <label className="label">Dükkan / Firma Adı</label>
            <input name="businessName" required className="inp" placeholder="Demir Hırdavat" autoFocus />
          </div>
          <div>
            <label className="label">Adın</label>
            <input name="name" required className="inp" placeholder="Mehmet Yılmaz" />
          </div>
          <div>
            <label className="label">E-posta</label>
            <input name="email" type="email" required className="inp" placeholder="ornek@eposta.com" />
          </div>
          <div>
            <label className="label">Şifre</label>
            <input name="password" type="password" required minLength={6} className="inp" placeholder="En az 6 karakter" />
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 6 }}>
            Hesabımı Oluştur
          </button>
        </form>

        <div style={{ marginTop: 24, fontSize: 14, textAlign: "center", color: "var(--fg-mute)" }}>
          Zaten hesabın var mı?{" "}
          <Link href="/giris" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>
            Giriş yap
          </Link>
        </div>
      </div>
    </div>
  );
}
