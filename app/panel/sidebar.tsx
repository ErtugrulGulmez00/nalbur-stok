"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/panel", label: "Özet", group: "İşlemler", icon: "📊" },
  { href: "/panel/satis", label: "Satış", group: "İşlemler", icon: "🛒" },
  { href: "/panel/alis", label: "Alış", group: "İşlemler", icon: "📥" },
  { href: "/panel/urunler", label: "Ürünler", group: "Defter", icon: "📦" },
  { href: "/panel/raflar", label: "Raflar", group: "Defter", icon: "🗄️" },
  { href: "/panel/sayim", label: "Sayım", group: "Defter", icon: "📋" },
  { href: "/panel/cari", label: "Cari Hesap", group: "Defter", icon: "👥" },
  { href: "/panel/kasa", label: "Kasa / Banka", group: "Defter", icon: "💰" },
  { href: "/panel/raporlar", label: "Raporlar", group: "Çıktı", icon: "📈" },
  { href: "/panel/ayarlar", label: "Ayarlar", group: "Yardım", icon: "⚙️" },
  { href: "/panel/yedek", label: "Yedek", group: "Yardım", icon: "💾" },
  { href: "/panel/rehber", label: "Kullanım Rehberi", group: "Yardım", icon: "📖" },
];

export function Sidebar({ businessName }: { businessName: string }) {
  const path = usePathname();
  const groups = Array.from(new Set(items.map((i) => i.group)));

  return (
    <aside className="side-nav">
      <div className="side-brand">
        <div className="side-brand-mark">N</div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="side-brand-name">Nalbur Stok</div>
          <div className="side-brand-sub">{businessName}</div>
        </div>
      </div>

      {groups.map((g) => (
        <div key={g}>
          <div className="side-group">{g}</div>
          {items.filter((i) => i.group === g).map((i) => {
            const active = i.href === "/panel" ? path === "/panel" : path.startsWith(i.href);
            return (
              <Link
                key={i.href}
                href={i.href}
                className={"side-item" + (active ? " active" : "")}
              >
                <span className="side-item-icon">{i.icon}</span>
                <span>{i.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </aside>
  );
}
