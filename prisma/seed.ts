import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@nalbur.com";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Demo hesap zaten var: demo@nalbur.com / 123456");
    return;
  }

  const tenant = await prisma.tenant.create({
    data: {
      name: "Önder Ticaret",
      slug: "demir-hirdavat-demo",
      cashAccounts: {
        create: [
          { name: "Kasa", kind: "cash", balance: 5000 },
          { name: "Banka", kind: "bank", balance: 25000 },
          { name: "POS", kind: "pos", balance: 0 },
        ],
      },
    },
  });

  await prisma.user.create({
    data: {
      tenantId: tenant.id,
      email,
      name: "Demo Kullanıcı",
      passwordHash: await bcrypt.hash("123456", 10),
      role: "owner",
    },
  });

  const vidaCat = await prisma.category.create({ data: { tenantId: tenant.id, name: "Vida / Civata" } });
  const boruCat = await prisma.category.create({ data: { tenantId: tenant.id, name: "Boru / Dirsek" } });
  const boyaCat = await prisma.category.create({ data: { tenantId: tenant.id, name: "Boya / Kimyasal" } });
  const elektCat = await prisma.category.create({ data: { tenantId: tenant.id, name: "Elektrik" } });

  const products = [
    { code: "V440", name: "Vida 4x40 Kendinden Delmeli", categoryId: vidaCat.id, unit: "adet", purchasePrice: 2.1, salePrice: 4, stock: 1820, minStock: 200 },
    { code: "V320", name: "Ahşap Vida 3,5x25", categoryId: vidaCat.id, unit: "adet", purchasePrice: 1.4, salePrice: 2.8, stock: 0, minStock: 50 },
    { code: "SIL-B", name: "Silikon Beyaz 310 ml", categoryId: boyaCat.id, unit: "adet", purchasePrice: 22, salePrice: 40, stock: 3, minStock: 10 },
    { code: "SIL-S", name: "Silikon Şeffaf 310 ml", categoryId: boyaCat.id, unit: "adet", purchasePrice: 22, salePrice: 40, stock: 47, minStock: 10 },
    { code: "BD12", name: "Bakır Dirsek 1/2″", categoryId: boruCat.id, unit: "adet", purchasePrice: 15, salePrice: 30, stock: 86, minStock: 10 },
    { code: "BD34", name: "Bakır Dirsek 3/4″", categoryId: boruCat.id, unit: "adet", purchasePrice: 24, salePrice: 46, stock: 4, minStock: 8 },
    { code: "DBL8", name: "Dübel 8 mm (100'lü paket)", categoryId: vidaCat.id, unit: "paket", purchasePrice: 38, salePrice: 75, stock: 34, minStock: 10 },
    { code: "KBL25", name: "Kablo 2,5 mm² NYA", categoryId: elektCat.id, unit: "metre", purchasePrice: 12, salePrice: 22, stock: 420, minStock: 50 },
    { code: "TFL", name: "Teflon Bant 12 mm", categoryId: boruCat.id, unit: "adet", purchasePrice: 5, salePrice: 12, stock: 6, minStock: 15 },
    { code: "BF2", name: "Boya Fırçası 2″", categoryId: boyaCat.id, unit: "adet", purchasePrice: 11, salePrice: 25, stock: 52, minStock: 10 },
  ];
  for (const p of products) {
    await prisma.product.create({ data: { ...p, tenantId: tenant.id, vatRate: 20 } });
  }

  await prisma.party.createMany({
    data: [
      { tenantId: tenant.id, kind: "customer", name: "Ahmet Usta (Karaca İnşaat)", phone: "05324421842", balance: 3552 },
      { tenantId: tenant.id, kind: "customer", name: "Hasan Elektrik", phone: "05411073022", balance: 1820 },
      { tenantId: tenant.id, kind: "supplier", name: "Seren Hırdavat Toptan", phone: "02164450000", balance: -8420 },
      { tenantId: tenant.id, kind: "supplier", name: "Boya Dünyası Dağıtım", balance: -6800 },
    ],
  });

  console.log("✓ Demo hesap oluşturuldu:");
  console.log("  E-posta: demo@nalbur.com");
  console.log("  Şifre:   123456");
}

main().finally(() => prisma.$disconnect());
