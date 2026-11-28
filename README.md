# Nalbur Stok — Stok Takip & Ön Muhasebe (SaaS)

Nalburiye / hırdavat için **çok kiracılı (multi-tenant)** stok takip ve ön muhasebe sistemi.
Her kullanıcı kayıt olur, kendi dükkanının verilerini görür — başka hesabın verisi görünmez.

## Teknoloji
- Next.js 16 (App Router) + TypeScript
- Prisma ORM + SQLite (geliştirme) → PostgreSQL (üretim)
- JWT auth (jose + bcryptjs)

## Hızlı Başlangıç

```bash
cd C:\DEVPACKS\stoktakipsistemi
npm run dev
```

Tarayıcıda: **http://localhost:3000**

### Demo hesap

- **E-posta:** `demo@nalbur.com`
- **Şifre:** `123456`

10 örnek ürün, 4 cari (2 müşteri, 2 tedarikçi), 3 kasa hesabı kurulu.

## Kendi hesabını kur

`/kayit` → dükkan adı, adın, e-posta, şifre → anında kendi panelin.

## Ekranlar

| Yol | Ne yapar |
|---|---|
| `/panel` | Özet: günlük satış, kritik stok, son hareketler |
| `/panel/satis` | Tezgah ekranı (POS) — stok otomatik düşer |
| `/panel/satis/[id]/fatura` | Fatura çıktısı (yazdır / PDF) |
| `/panel/alis` | Tedarikçi faturaları — stok artar, cari yazılır |
| `/panel/urunler` | Ürün listesi + arama + ekle/düzenle |
| `/panel/cari` | Veresiye defteri, tahsilat, ödeme |
| `/panel/kasa` | Kasa + Banka + POS hareketleri |
| `/panel/raporlar` | Kâr-zarar, en kârlı ürünler |

## Multi-Tenant (Çok Kiracılı) Mimari

```
Tenant (Nalbur) → Users
                → Products, Parties (customer/supplier)
                → Sales, Purchases
                → CashAccounts, CashMovements
                → CariMovements
```

Her sorguya `tenantId` filtresi uygulanır. Bir kullanıcı sadece kendi `tenantId`'si altındaki veriyi görebilir.

## Geliştirici Komutları

```bash
npm run dev              # Dev server (localhost:3000)
npm run build            # Üretim build
npx prisma studio        # Veritabanı GUI (localhost:5555)
npx prisma migrate dev   # Yeni migration
npx tsx prisma/seed.ts   # Demo veri yükle
```

## Veritabanı Reset

```bash
# Tüm verileri sil, sıfırdan başla
rm prisma/dev.db
npx prisma migrate dev
npx tsx prisma/seed.ts
```

## Üretime Alırken

1. `datasource db` provider'ı `postgresql`'e çevir
2. Supabase / Hetzner / DigitalOcean'da PostgreSQL kur
3. `.env` → `DATABASE_URL` güncelle, güçlü `JWT_SECRET` ver
4. Vercel'e deploy (GitHub + bağla) veya VPS'de `pm2 + next start`

## Yapılacaklar

- [ ] Excel içe/dışa aktarım
- [ ] Çoklu kullanıcı (patron + tezgahtar, rol bazlı)
- [ ] Mobil görünüm iyileştirme
- [ ] Yedekleme (otomatik günlük)
- [ ] E-Fatura entegrasyonu
- [ ] SMS bakiye bildirimi

---

`_demo_v1/` — ilk HTML demo (referans amaçlı tutuluyor, silebilirsin)
