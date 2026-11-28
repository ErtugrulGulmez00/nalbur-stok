"use server";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export type PurchaseItemInput = {
  productId: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
};

export type NewPurchaseInput = {
  partyId: string;
  invoiceNo?: string;
  paymentMethod: "cash" | "bank" | "credit";
  items: PurchaseItemInput[];
};

export async function createPurchase(input: NewPurchaseInput) {
  const s = await requireSession();
  if (input.items.length === 0) throw new Error("En az bir kalem ekle");
  if (!input.partyId) throw new Error("Tedarikçi seç");

  const subtotal = input.items.reduce((a, b) => a + b.quantity * b.unitPrice, 0);
  const vatTotal = input.items.reduce((a, b) => a + (b.quantity * b.unitPrice * b.vatRate) / 100, 0);
  const total = subtotal + vatTotal;

  const last = await prisma.purchase.aggregate({
    where: { tenantId: s.tenantId },
    _max: { number: true },
  });
  const number = (last._max.number ?? 0) + 1;

  const products = await prisma.product.findMany({
    where: { tenantId: s.tenantId, id: { in: input.items.map((i) => i.productId) } },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  const cashAccounts = await prisma.cashAccount.findMany({ where: { tenantId: s.tenantId } });
  const cashAcc = cashAccounts.find((a) => a.kind === "cash");
  const bankAcc = cashAccounts.find((a) => a.kind === "bank");

  await prisma.$transaction(async (tx) => {
    const created = await tx.purchase.create({
      data: {
        tenantId: s.tenantId,
        number,
        partyId: input.partyId,
        userId: s.userId,
        invoiceNo: input.invoiceNo,
        subtotal,
        vatTotal,
        total,
        paymentMethod: input.paymentMethod,
        cashAccountId:
          input.paymentMethod === "cash" ? cashAcc?.id ?? null :
          input.paymentMethod === "bank" ? bankAcc?.id ?? null : null,
        items: {
          create: input.items.map((i) => {
            const p = productMap.get(i.productId);
            return {
              productId: i.productId,
              name: p?.name ?? "",
              quantity: i.quantity,
              unitPrice: i.unitPrice,
              vatRate: i.vatRate,
              total: i.quantity * i.unitPrice * (1 + i.vatRate / 100),
            };
          }),
        },
      },
    });

    for (const item of input.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: {
          stock: { increment: item.quantity },
          purchasePrice: item.unitPrice, // update last purchase price
        },
      });
    }

    if (input.paymentMethod === "cash" && cashAcc) {
      await tx.cashMovement.create({
        data: { tenantId: s.tenantId, cashAccountId: cashAcc.id, direction: "out", amount: total, description: `Alış #${number}`, purchaseId: created.id },
      });
      await tx.cashAccount.update({ where: { id: cashAcc.id }, data: { balance: { decrement: total } } });
    } else if (input.paymentMethod === "bank" && bankAcc) {
      await tx.cashMovement.create({
        data: { tenantId: s.tenantId, cashAccountId: bankAcc.id, direction: "out", amount: total, description: `Alış #${number} (havale)`, purchaseId: created.id },
      });
      await tx.cashAccount.update({ where: { id: bankAcc.id }, data: { balance: { decrement: total } } });
    } else if (input.paymentMethod === "credit") {
      await tx.cariMovement.create({
        data: { partyId: input.partyId, direction: "credit", amount: total, description: `Alış #${number} (vadeli)`, purchaseId: created.id },
      });
      await tx.party.update({ where: { id: input.partyId }, data: { balance: { decrement: total } } });
    }
  });

  redirect("/panel/alis");
}
