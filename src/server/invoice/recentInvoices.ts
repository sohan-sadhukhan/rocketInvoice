"use server";

import prisma from "@/lib/database/dbClient";
import { getOwnedBusinessId } from "@/lib/database/getOwnedBusinessId";

const recentInvoices = async (currentBusinessId: string) => {
  const businessId = await getOwnedBusinessId(currentBusinessId);
  if (!businessId) return [];

  const thisMonthInvoices = await prisma.invoice.findMany({
    where: {
      businessId,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 5,
  });

  return thisMonthInvoices.map((invoice) => ({
    status: invoice.status,
    ammount: Number(invoice.total),
    createdAt: invoice.createdAt,
    clientName: invoice.clientName,
  }));
};

export default recentInvoices;
