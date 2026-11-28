import Link from "next/link";
import { redirect } from "next/navigation";
import { login, getSession } from "@/lib/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string }>;
}) {
  const s = await getSession();
  if (s) redirect("/panel");
  const { e } = await searchParams;

  async function doLogin(formData: FormData) {
    "use server";
    const email = String(formData.get("email") || "");
    const password = String(formData.get("password") || "");
    try {
      await login(email, password);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Hata";
      redirect("/giris?e=" + encodeURIComponent(msg));
    }
    redirect("/panel");
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-mark">N</div>
          <div>
            <div className="auth-title">Nalbur Stok</div>
            <div className="auth-sub">Hesabına giriş yap</div>
          </div>
        </div>

        {e && <div className="notice bad">{e}</div>}

        <form action={doLogin} style={{ display: "grid", gap: 16 }}>
          <div>
            <label className="label">E-posta</label>
            <input name="email" type="email" required className="inp" autoFocus placeholder="ornek@eposta.com" />
          </div>
          <div>
            <label className="label">Şifre</label>
            <input name="password" type="password" required className="inp" placeholder="••••••••" />
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 6 }}>
            Giriş yap
          </button>
        </form>

        <div style={{ marginTop: 24, fontSize: 14, textAlign: "center", color: "var(--fg-mute)" }}>
          Hesabın yok mu?{" "}
          <Link href="/kayit" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>
            Hemen kayıt ol
          </Link>
        </div>
      </div>
    </div>
  );
}
