# Vercel Deploy — 10 Dakikada Canlıya Al

## 1️⃣ PostgreSQL Veritabanı (Neon — ücretsiz, 2 dk)

1. https://console.neon.tech/signup aç
2. GitHub ile giriş yap (hızlı)
3. "Create Project" → Project name: `nalbur-stok` → Region: **Frankfurt (eu-central-1)** → Create
4. Dashboard'da üstte **"Connection string"** kısmında dropdown'dan **Prisma** seç
5. Kutudaki URL'yi kopyala — şuna benzer:
   `postgresql://neondb_owner:xxx@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`

Bunu **not defterine kaydet**, lazım olacak.

## 2️⃣ GitHub Repo (3 dk)

1. https://github.com/new aç
2. Repository name: `nalbur-stok`
3. **Private** seç (müşteri verisi olacak)
4. "Create repository" bas
5. Açılan sayfada **"push an existing repository"** altındaki komutları KULLANMA — ben hazır verdim:

Terminal (C:\DEVPACKS\stoktakipsistemi klasöründe):

```bash
git remote add origin https://github.com/KULLANICIADIN/nalbur-stok.git
git push -u origin main
```

(KULLANICIADIN yerine kendi github kullanıcı adını yaz)

## 3️⃣ Vercel Deploy (5 dk)

1. https://vercel.com/signup aç
2. GitHub ile giriş yap
3. Dashboard'da **"Add New... → Project"** bas
4. `nalbur-stok` reposunu seç → **Import**
5. **Environment Variables** kısmını aç, iki tane ekle:

| Name | Value |
|------|-------|
| `DATABASE_URL` | Neon'dan aldığın PostgreSQL URL |
| `JWT_SECRET` | 48+ karakter rastgele string. Terminalden üret: `openssl rand -base64 48` ya da https://randomkeygen.com |

6. Framework Preset: **Next.js** (otomatik seçili)
7. Build Command: `npm run build` (otomatik, değiştirme)
8. **Deploy** bas

Build ~2 dakika sürer. "Prisma generate", "migrate deploy", "next build" sırayla çalışır.

## 4️⃣ Canlı URL + Demo Hesap Oluştur

Deploy bittikten sonra Vercel sana bir URL verir: `https://nalbur-stok-abc123.vercel.app`

1. Bu URL'yi aç → `/kayit`'e git → demo hesap oluştur:
   - Firma: **Önder Ticaret**
   - Ad: **Demo**
   - E-posta: `demo@nalbur.com`
   - Şifre: `demo1234`

2. **İçeri gir → `/panel/yedek`**
3. **Yedek Yükle** → yerel makineden indirdiğin `yedek-*.json` dosyasını seç → onayla
4. Mevcut veri yerine eski test verilerin gelir

## 5️⃣ Özel Alan Adı (Opsiyonel)

Vercel Dashboard → Project → **Domains** → Add. GoDaddy/Namecheap vs'den aldığın alanı bağlayabilirsin.

---

## Sorun çıkarsa

**Build Failed → Prisma migrate deploy hatası:**
- Neon URL yanlış. Dashboard'dan tekrar kopyala, sonuna `?sslmode=require` eklendiğinden emin ol.

**Build Failed → "Can't reach database":**
- Neon projesinin "Idle" durumunda olabilir. Dashboard'da Project'e tıklayınca aktive olur, tekrar deploy et.

**JWT_SECRET hatası:**
- Boş olmasın. 32+ karakter olmalı.

**404 veya 500:**
- Vercel Dashboard → Deployments → son deployment → Logs'a bak, hatayı gör.

---

## Lokal Geliştirmeye Devam Etmek İçin

Yerel SQLite dosyası silinmedi (`prisma/dev.db`). Ama şema artık PostgreSQL. İki seçenek:

**A) Yerelde de Neon kullan:** `.env` dosyana prod'un aynısı `DATABASE_URL` koy. Yerel değişiklikler direkt canlıya yansır (dikkat!).

**B) Yerele ayrı bir Neon projesi aç:** "nalbur-stok-dev" diye ayrı veritabanı. `.env`'de bunun URL'si olsun, Vercel'de prod URL'si olsun.

**Önerim: B** — lokalde test ederken müşteri verisini etkilemezsin.
