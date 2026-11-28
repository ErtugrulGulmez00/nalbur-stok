"use server";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export type CountItemInput = {
  productId: string;
  expected: number;
  counted: number;
};

export async function saveCount(input: { note?: string; items: CountItemInput[] }) {
  const s = await requireSession();
  if (input.items.length === 0) throw new Error("Sayılacak ürün yok");

  // only save items that were actually counted (counted !== expected OR explicitly entered)
  const diffs = input.items.map((i) => ({
    ...i,
    difference: i.counted - i.expected,
  }));

  const last = await prisma.stockCount.aggregate({
    where: { tenantId: s.tenantId },
    _max: { number: true },
  });
  const number = (last._max.number ?? 0) + 1;

  await prisma.$transaction(async (tx) => {
    await tx.stockCount.create({
      data: {
        tenantId: s.tenantId,
        number,
        note: input.note || null,
        items: {
          create: diffs.map((d) => ({
            productId: d.productId,
            expectedStock: d.expected,
            countedStock: d.counted,
            difference: d.difference,
          })),
        },
      },
    });

    // Apply counted stock as the new stock
    for (const d of diffs) {
      if (d.difference !== 0) {
        await tx.product.update({
          where: { id: d.productId },
          data: { stock: d.counted },
        });
      }
    }
  });

  redirect("/panel/sayim");
}
