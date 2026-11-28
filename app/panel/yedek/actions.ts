"use server";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const BACKUP_VERSION = 1;

export type BackupData = {
  version: number;
  exportedAt: string;
  tenant: { name: string; slug: string };
  categories: Array<{ id: string; name: string }>;
  shelves: Array<{ id: string; code: string; name: string | null; area: string | null; note: string | null }>;
  products: Array<{
    id: string; code: string; name: string; categoryId: string | null; shelfId: string | null;
    unit: string; purchasePrice: number; salePrice: number; stock: number; minStock: number; vatRate: number;
  }>;
  parties: Array<{
    id: string; kind: string; name: string; phone: string | null;
    taxNumber: string | null; address: string | null; balance: number;
  }>;
  cashAccounts: Array<{ id: string; name: string; kind: string; balance: number }>;
  sales: Array<{
    id: string; number: number; partyId: string | null; subtotal: number; vatTotal: number;
    total: number; paymentMethod: string; cashAccountId: string | null; note: string | null; createdAt: string;
    items: Array<{ productId: string; name: string; quantity: number; unitPrice: number; vatRate: number; total: number }>;
  }>;
  purchases: Array<{
    id: string; number: number; partyId: string; invoiceNo: string | null; subtotal: number;
    vatTotal: number; total: number; paymentMethod: string; cashAccountId: string | null;
    dueDate: string | null; createdAt: string;
    items: Array<{ productId: string; name: string; quantity: number; unitPrice: number; vatRate: number; total: number }>;
  }>;
  cashMovements: Array<{
    id: string; cashAccountId: string; direction: string; amount: number;
    description: string; saleId: string | null; purchaseId: string | null; createdAt: string;
  }>;
  cariMovements: Array<{
    id: string; partyId: string; direction: string; amount: number;
    description: string; saleId: string | null; purchaseId: string | null; createdAt: string;
  }>;
};

export async function exportBackup(): Promise<{ filename: string; data: string }> {
  const s = await requireSession();
  const tenantId = s.tenantId;

  const [tenant, categories, shelves, products, parties, cashAccounts, sales, purchases, cashMovements, cariMovements] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: tenantId } }),
    prisma.category.findMany({ where: { tenantId } }),
    prisma.shelf.findMany({ where: { tenantId } }),
    prisma.product.findMany({ where: { tenantId } }),
    prisma.party.findMany({ where: { tenantId } }),
    prisma.cashAccount.findMany({ where: { tenantId } }),
    prisma.sale.findMany({ where: { tenantId }, include: { items: true } }),
    prisma.purchase.findMany({ where: { tenantId }, include: { items: true } }),
    prisma.cashMovement.findMany({ where: { tenantId } }),
    prisma.cariMovement.findMany({ where: { party: { tenantId } } }),
  ]);

  const backup: BackupData = {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    tenant: { name: tenant!.name, slug: tenant!.slug },
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
    shelves: shelves.map((sh) => ({ id: sh.id, code: sh.code, name: sh.name, area: sh.area, note: sh.note })),
    products: products.map((p) => ({
      id: p.id, code: p.code, name: p.name, categoryId: p.categoryId, shelfId: p.shelfId,
      unit: p.unit, purchasePrice: p.purchasePrice, salePrice: p.salePrice,
      stock: p.stock, minStock: p.minStock, vatRate: p.vatRate,
    })),
    parties: parties.map((p) => ({
      id: p.id, kind: p.kind, name: p.name, phone: p.phone,
      taxNumber: p.taxNumber, address: p.address, balance: p.balance,
    })),
    cashAccounts: cashAccounts.map((a) => ({ id: a.id, name: a.name, kind: a.kind, balance: a.balance })),
    sales: sales.map((s) => ({
      id: s.id, number: s.number, partyId: s.partyId, subtotal: s.subtotal, vatTotal: s.vatTotal,
      total: s.total, paymentMethod: s.paymentMethod, cashAccountId: s.cashAccountId,
      note: s.note, createdAt: s.createdAt.toISOString(),
      items: s.items.map((i) => ({
        productId: i.productId, name: i.name, quantity: i.quantity,
        unitPrice: i.unitPrice, vatRate: i.vatRate, total: i.total,
      })),
    })),
    purchases: purchases.map((p) => ({
      id: p.id, number: p.number, partyId: p.partyId, invoiceNo: p.invoiceNo,
      subtotal: p.subtotal, vatTotal: p.vatTotal, total: p.total,
      paymentMethod: p.paymentMethod, cashAccountId: p.cashAccountId,
      dueDate: p.dueDate?.toISOString() ?? null, createdAt: p.createdAt.toISOString(),
      items: p.items.map((i) => ({
        productId: i.productId, name: i.name, quantity: i.quantity,
        unitPrice: i.unitPrice, vatRate: i.vatRate, total: i.total,
      })),
    })),
    cashMovements: cashMovements.map((m) => ({
      id: m.id, cashAccountId: m.cashAccountId, direction: m.direction,
      amount: m.amount, description: m.description, saleId: m.saleId,
      purchaseId: m.purchaseId, createdAt: m.createdAt.toISOString(),
    })),
    cariMovements: cariMovements.map((m) => ({
      id: m.id, partyId: m.partyId, direction: m.direction,
      amount: m.amount, description: m.description, saleId: m.saleId,
      purchaseId: m.purchaseId, createdAt: m.createdAt.toISOString(),
    })),
  };

  const safe = tenant!.name.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();
  const date = new Date().toISOString().slice(0, 10);
  return {
    filename: `yedek-${safe}-${date}.json`,
    data: JSON.stringify(backup, null, 2),
  };
}

export type RestoreResult = {
  ok: boolean;
  message: string;
  counts?: Record<string, number>;
};

export async function restoreBackup(formData: FormData): Promise<RestoreResult> {
  const s = await requireSession();
  const tenantId = s.tenantId;
  const file = formData.get("file") as File | null;
  if (!file) return { ok: false, message: "Dosya seçilmedi" };

  let backup: BackupData;
  try {
    const text = await file.text();
    backup = JSON.parse(text) as BackupData;
  } catch {
    return { ok: false, message: "Dosya okunamadı — geçersiz JSON" };
  }

  if (!backup.version || backup.version > BACKUP_VERSION) {
    return { ok: false, message: "Desteklenmeyen yedek dosyası formatı" };
  }
  if (!backup.products || !backup.parties) {
    return { ok: false, message: "Dosya eksik veya geçersiz" };
  }

  await prisma.$transaction(async (tx) => {
    // Delete existing data in reverse dependency order
    await tx.cariMovement.deleteMany({ where: { party: { tenantId } } });
    await tx.cashMovement.deleteMany({ where: { tenantId } });
    await tx.saleItem.deleteMany({ where: { sale: { tenantId } } });
    await tx.sale.deleteMany({ where: { tenantId } });
    await tx.purchaseItem.deleteMany({ where: { purchase: { tenantId } } });
    await tx.purchase.deleteMany({ where: { tenantId } });
    await tx.stockCountItem.deleteMany({ where: { stockCount: { tenantId } } });
    await tx.stockCount.deleteMany({ where: { tenantId } });
    await tx.product.deleteMany({ where: { tenantId } });
    await tx.party.deleteMany({ where: { tenantId } });
    await tx.shelf.deleteMany({ where: { tenantId } });
    await tx.category.deleteMany({ where: { tenantId } });
    await tx.cashAccount.deleteMany({ where: { tenantId } });

    // Re-create in dependency order
    for (const c of backup.categories) {
      await tx.category.create({ data: { id: c.id, tenantId, name: c.name } });
    }
    for (const sh of backup.shelves) {
      await tx.shelf.create({
        data: { id: sh.id, tenantId, code: sh.code, name: sh.name, area: sh.area, note: sh.note },
      });
    }
    for (const a of backup.cashAccounts) {
      await tx.cashAccount.create({
        data: { id: a.id, tenantId, name: a.name, kind: a.kind, balance: a.balance },
      });
    }
    for (const p of backup.products) {
      await tx.product.create({
        data: {
          id: p.id, tenantId, code: p.code, name: p.name,
          categoryId: p.categoryId, shelfId: p.shelfId, unit: p.unit,
          purchasePrice: p.purchasePrice, salePrice: p.salePrice,
          stock: p.stock, minStock: p.minStock, vatRate: p.vatRate,
        },
      });
    }
    for (const p of backup.parties) {
      await tx.party.create({
        data: {
          id: p.id, tenantId, kind: p.kind, name: p.name, phone: p.phone,
          taxNumber: p.taxNumber, address: p.address, balance: p.balance,
        },
      });
    }

    // Need a user for sale/purchase references
    const user = await tx.user.findFirst({ where: { tenantId } });
    if (!user) throw new Error("Kullanıcı bulunamadı");

    for (const sale of backup.sales) {
      await tx.sale.create({
        data: {
          id: sale.id, tenantId, number: sale.number, partyId: sale.partyId, userId: user.id,
          subtotal: sale.subtotal, vatTotal: sale.vatTotal, total: sale.total,
          paymentMethod: sale.paymentMethod, cashAccountId: sale.cashAccountId,
          note: sale.note, createdAt: new Date(sale.createdAt),
          items: { create: sale.items },
        },
      });
    }
    for (const pur of backup.purchases) {
      await tx.purchase.create({
        data: {
          id: pur.id, tenantId, number: pur.number, partyId: pur.partyId, userId: user.id,
          invoiceNo: pur.invoiceNo, subtotal: pur.subtotal, vatTotal: pur.vatTotal, total: pur.total,
          paymentMethod: pur.paymentMethod, cashAccountId: pur.cashAccountId,
          dueDate: pur.dueDate ? new Date(pur.dueDate) : null,
          createdAt: new Date(pur.createdAt),
          items: { create: pur.items },
        },
      });
    }

    for (const m of backup.cashMovements) {
      await tx.cashMovement.create({
        data: {
          id: m.id, tenantId, cashAccountId: m.cashAccountId, direction: m.direction,
          amount: m.amount, description: m.description, saleId: m.saleId,
          purchaseId: m.purchaseId, createdAt: new Date(m.createdAt),
        },
      });
    }
    for (const m of backup.cariMovements) {
      await tx.cariMovement.create({
        data: {
          id: m.id, partyId: m.partyId, direction: m.direction,
          amount: m.amount, description: m.description, saleId: m.saleId,
          purchaseId: m.purchaseId, createdAt: new Date(m.createdAt),
        },
      });
    }

    // Update tenant name from backup
    await tx.tenant.update({
      where: { id: tenantId },
      data: { name: backup.tenant.name },
    });
  });

  return {
    ok: true,
    message: "Yedek başarıyla yüklendi — tüm veriler geri geldi",
    counts: {
      Kategori: backup.categories.length,
      Raf: backup.shelves.length,
      Ürün: backup.products.length,
      Cari: backup.parties.length,
      Satış: backup.sales.length,
      Alış: backup.purchases.length,
    },
  };
}
