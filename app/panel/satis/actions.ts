"use server";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export type SaleItemInput = {
  productId: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
};

export type NewSaleInput = {
  partyId: string | null;
  paymentMethod: "cash" | "card" | "credit";
  items: SaleItemInput[];
  note?: string;
};

export async function createSale(input: NewSaleInput) {
  const s = await requireSession();
  if (input.items.length === 0) throw new Error("Sepet boş");

  const subtotal = input.items.reduce((a, b) => a + b.quantity * b.unitPrice, 0);
  const vatTotal = input.items.reduce(
    (a, b) => a + (b.quantity * b.unitPrice * b.vatRate) / 100,
    0
  );
  const total = subtotal + vatTotal;

  const lastSale = await prisma.sale.aggregate({
    where: { tenantId: s.tenantId },
    _max: { number: true },
  });
  const number = (lastSale._max.number ?? 0) + 1;

  const products = await prisma.product.findMany({
    where: { tenantId: s.tenantId, id: { in: input.items.map((i) => i.productId) } },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  const cashAccounts = await prisma.cashAccount.findMany({ where: { tenantId: s.tenantId } });
  const cashAcc = cashAccounts.find((a) => a.kind === "cash");
  const posAcc = cashAccounts.find((a) => a.kind === "pos");

  const sale = await prisma.$transaction(async (tx) => {
    const created = await tx.sale.create({
      data: {
        tenantId: s.tenantId,
        number,
        partyId: input.partyId,
        userId: s.userId,
        subtotal,
        vatTotal,
        total,
        paymentMethod: input.paymentMethod,
        cashAccountId:
          input.paymentMethod === "cash" ? cashAcc?.id ?? null :
          input.paymentMethod === "card" ? posAcc?.id ?? null : null,
        note: input.note,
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
        data: { stock: { decrement: item.quantity } },
      });
    }

    if (input.paymentMethod === "cash" && cashAcc) {
      await tx.cashMovement.create({
        data: {
          tenantId: s.tenantId,
          cashAccountId: cashAcc.id,
          direction: "in",
          amount: total,
          description: `Satış #${number}`,
          saleId: created.id,
        },
      });
      await tx.cashAccount.update({
        where: { id: cashAcc.id },
        data: { balance: { increment: total } },
      });
    } else if (input.paymentMethod === "card" && posAcc) {
      await tx.cashMovement.create({
        data: {
          tenantId: s.tenantId,
          cashAccountId: posAcc.id,
          direction: "in",
          amount: total,
          description: `Satış #${number} (kart)`,
          saleId: created.id,
        },
      });
      await tx.cashAccount.update({
        where: { id: posAcc.id },
        data: { balance: { increment: total } },
      });
    } else if (input.paymentMethod === "credit" && input.partyId) {
      await tx.cariMovement.create({
        data: {
          partyId: input.partyId,
          direction: "debit",
          amount: total,
          description: `Satış #${number} (veresiye)`,
          saleId: created.id,
        },
      });
      await tx.party.update({
        where: { id: input.partyId },
        data: { balance: { increment: total } },
      });
    }

    return created;
  });

  redirect(`/panel/satis/${sale.id}/fatura`);
}

export async function createParty(input: {
  name: string;
  kind: "customer" | "supplier" | "both";
  phone?: string;
  taxNumber?: string;
  address?: string;
}) {
  const s = await requireSession();
  return prisma.party.create({
    data: {
      tenantId: s.tenantId,
      ...input,
    },
  });
}
