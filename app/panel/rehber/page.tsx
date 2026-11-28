import Link from "next/link";
import { requireSession } from "@/lib/auth";

export default async function RehberPage() {
  await requireSession();

  return (
    <div style={{ maxWidth: 820 }}>
      <div className="page-head">
        <div>
          <div className="page-title">📖 Kullanım Rehberi</div>
          <div className="page-sub">Sistem nasıl kullanılır, nereden başlanır</div>
        </div>
      </div>

      <div style={{ display: "grid", gap: 20 }}>
        <Section
          icon="🚀"
          title="Başlarken — 10 dakikada hazır ol"
          steps={[
            "Ayarlar → Firma adı, logo ve dükkan bilgilerini gir.",
            "Raflar → Dükkandaki rafları tanımla (A-1, A-2, B-1 gibi).",
            "Ürünler → Yeni Ürün'den ilk 10-20 ürününü ekle, ya da Excel Aktarım'dan toplu yükle.",
            "Cari Hesap → En sık işlem yaptığın 5-10 müşteri/tedarikçiyi ekle.",
            "Satış → Hemen deneme satışı yap, akışı anla."
          ]}
        />

        <Section
          icon="📦"
          title="Ürün Ekleme"
          body="İki yol var:"
          steps={[
            "Tek tek ekle: Ürünler → + Yeni Ürün. Kısa kod (V440 gibi), ad, kategori, raf, birim, alış/satış fiyatı, stok miktarı gir.",
            "Excel'den topluca: Ürünler → Excel Aktarım → Önce boş şablon için bir ürün ekleyip 'Dışa Aktar' yap, aynı formatı doldurup 'İçe Aktar'a yükle."
          ]}
          tip="Kısa kod çok önemli: satışta tezgahtar 'V440' yazınca ürün hemen çıksın. Vida 4x40 → V440 gibi anlamlı kısaltmalar seç."
        />

        <Section
          icon="🛒"
          title="Satış Yapma"
          steps={[
            "Sol menüden Satış'a gir.",
            "Üstteki arama kutusuna ürün adı veya kısa kod yaz (örn: 'vida' veya 'V440').",
            "Çıkan karta tıkla → sağdaki sepete eklenir.",
            "Miktar ve fiyatı istersen değiştir (sepette input var).",
            "Müşteri seç — veresiye ise listeden, peşin ise 'Peşin Müşteri'.",
            "Ödeme türünü seç: Nakit / Kart / Veresiye.",
            "'Satışı Tamamla' → Stok otomatik düşer, kasa/cari güncellenir, fatura ekranı açılır."
          ]}
          tip="Veresiye satışta mutlaka müşteri seç. Yoksa kime borç yazıldığı belli olmaz."
        />

        <Section
          icon="📥"
          title="Alış Faturası (tedarikçiden mal geldi)"
          steps={[
            "Alış → + Yeni Alış.",
            "Tedarikçiyi seç (yoksa Cari Hesap'tan önce ekle).",
            "Tedarikçinin fatura numarasını yaz.",
            "Ödeme: Vadeli (hemen ödenmedi) / Nakit (kasadan) / Havale (bankadan).",
            "Kalemler bölümünde + Satır Ekle ile ürünleri ekle, miktar ve birim fiyat gir.",
            "Faturayı Kaydet → Stok otomatik artar, alış fiyatı güncellenir, tedarikçi bakiyesi işler."
          ]}
        />

        <Section
          icon="👥"
          title="Veresiye & Cari Hesap"
          body="Her müşteri ve tedarikçinin bir cari hesabı var. Alış/satışta otomatik işler."
          steps={[
            "Cari Hesap'tan birini aç → ekstresini gör (ne zaman ne borç/alacak oluşmuş).",
            "Sağdaki form → Tahsilat (müşteriden para aldın) veya Ödeme (tedarikçiye para verdin).",
            "Kaydet → Bakiye düzeltir, aynı anda kasa hareketi de otomatik düşer."
          ]}
          tip="Müşteri aradığında 'ne kadar borcum var abi?' diye soracak — cari hesaptan 1 saniyede söylersin."
        />

        <Section
          icon="🗄️"
          title="Raflar — Ürünü nerede bulacaksın"
          body="Nalburiyede binlerce ürün var, çırak her birini nerede olduğunu bilemez. Raflar bunu çözer."
          steps={[
            "Raflar → + Yeni Raf (örn: A-1, Bölge: A Koridoru, Açıklama: Vidalar).",
            "Ürünü düzenle → Raf kutusunda A-1'i seç.",
            "Satış ekranında ürün kartında '📍 A-1' etiketi görünür, çırak hemen bulur.",
            "Raflar sayfasında A-1'e tıklayınca o rafta ne var görürsün."
          ]}
        />

        <Section
          icon="📋"
          title="Stok Sayımı (ayda bir / yılda bir)"
          body="Fiziksel sayım yapıp sistemdeki miktarla karşılaştır."
          steps={[
            "Sayım → + Yeni Sayım.",
            "Hangi rafı sayacağını seç (ya da 'Tüm Ürünler').",
            "Her ürünün 'Sayılan' kutusuna fiziksel sayımı yaz. Sistemdekiyle aynıysa 'Doğru' butonuna bas.",
            "Fark varsa (fazla/eksik) yeşil/kırmızı etiket çıkar.",
            "Sayımı Tamamla → farklı olan ürünlerin stoğu otomatik düzelir, kayıt tutulur."
          ]}
          tip="Yapmasan sistem gerçeklikle uyuşmaz. Yılda en az 1 kere, mümkünse ayda bir yap."
        />

        <Section
          icon="💰"
          title="Kasa & Banka"
          body="Günlük para hareketlerin burada. Satış/alış/tahsilat/ödeme otomatik işler."
          steps={[
            "Kasa'dan günlük 'kasamda ne kadar olmalı' rakamını görürsün.",
            "Kasa gerçekliyle uyuşmazsa hatayı buradan takip edersin (hangi işlem anormal).",
            "Banka ve POS bakiyeleri de ayrı tutuluyor."
          ]}
        />

        <Section
          icon="💾"
          title="Yedek Alma (ÖNEMLİ)"
          body="Verilerini kaybetmemek için düzenli yedek al."
          steps={[
            "Yedek → 'Yedek İndir' → bilgisayarına .json dosyası iner.",
            "Bu dosyayı güvenli yere kopyala (Google Drive, USB, e-posta).",
            "Sorun olursa Yedek → 'Yedek Yükle' → kayıtlı dosyayı seç → veriler geri gelir."
          ]}
          tip="Haftada 1 yedek al. Sistem çöker, bilgisayar bozulur — yedek olmazsa yıllarca uğraşın gider."
        />

        <Section
          icon="📈"
          title="Raporlar"
          steps={[
            "Aylık ciro ve kârı görürsün.",
            "En kârlı ürünleri sıralı listede — hangisi sana para kazandırıyor?",
            "Ortalama sepet tutarı — müşteri başına ne satıyorsun?",
            "Marj analizi — hangi ürünün kârı yüksek?"
          ]}
          tip="Ayın sonunda 5 dakika raporlara bak, nerede para kazanıp kaybettiğini anlarsın."
        />

        <Section
          icon="👥"
          title="Tezgahtar Ekleme"
          body="Birden fazla kişi sisteme girsin istiyorsan:"
          steps={[
            "Ayarlar → Kullanıcılar → + Yeni Kullanıcı.",
            "Ad, e-posta, geçici şifre gir.",
            "Rol: Patron (her şeyi görür) veya Tezgahtar.",
            "Yeni kullanıcı kendi şifresiyle giriş yapar, aynı dükkanın verisini görür."
          ]}
        />

        <div className="card" style={{ padding: 24, background: "var(--accent-soft)", border: "1.5px solid var(--accent)" }}>
          <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 8, color: "var(--accent)" }}>
            💡 Günlük iş akışı önerisi
          </div>
          <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9, color: "var(--fg)" }}>
            <li><b>Sabah:</b> Özet'e bak — kritik stok uyarıları var mı?</li>
            <li><b>Gün içi:</b> Satış/alış otomatik, veresiye aldıkça cari seç.</li>
            <li><b>Akşam kapanışta:</b> Kasa → bugünkü hareketleri gözden geçir, sayım yap (kasada ne olmalı?)</li>
            <li><b>Hafta sonunda:</b> Yedek al (💾).</li>
            <li><b>Ay sonunda:</b> Raporlar → ciro ve kâr.</li>
          </ol>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, marginBottom: 10 }}>❓ Takıldığın bir yer varsa</div>
          <div className="muted" style={{ fontSize: 14, lineHeight: 1.7 }}>
            Sistemi yapan arkadaşa (kardeşine/kuzenine) sor — her dükkanın işi farklı,
            senin ihtiyacın başkasınınkinden farklı olabilir. Küçük özellikler eklenebilir.
          </div>
          <Link href="/panel" className="btn btn-primary" style={{ marginTop: 14 }}>
            Özete Dön
          </Link>
        </div>
      </div>
    </div>
  );
}

function Section({ icon, title, body, steps, tip }: {
  icon: string;
  title: string;
  body?: string;
  steps?: string[];
  tip?: string;
}) {
  return (
    <div className="card" style={{ padding: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: body || steps ? 14 : 0 }}>
        <span style={{ fontSize: 28 }}>{icon}</span>
        <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.01em" }}>{title}</div>
      </div>
      {body && <div style={{ fontSize: 15, color: "var(--fg-mute)", marginBottom: steps ? 14 : 0, lineHeight: 1.7 }}>{body}</div>}
      {steps && (
        <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9, fontSize: 15 }}>
          {steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      )}
      {tip && (
        <div style={{
          marginTop: 14, padding: "10px 14px",
          background: "var(--warn-soft)", color: "var(--warn)",
          borderRadius: 10, fontSize: 13.5, fontWeight: 500,
          borderLeft: "3px solid var(--warn)",
        }}>
          💡 <b>İpucu:</b> {tip}
        </div>
      )}
    </div>
  );
}
