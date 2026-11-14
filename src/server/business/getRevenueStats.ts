"use server";

import prisma from "@/lib/database/dbClient";
import { getOwnedBusinessId } from "@/lib/database/getOwnedBusinessId";

const getRevenueStats = async (currentBusinessId: string) => {
  const businessId = await getOwnedBusinessId(currentBusinessId);
  if (!businessId) return { revenue: "0.00", revenueGrowthPercentage: "0.0" };

  const now = new Date();

  const startofMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endofMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const thisMonthRevenueResult = await prisma.invoice.aggregate({
    where: {
      businessId,
      status: "paid",
      createdAt: {
        gte: startofMonth,
        lt: endofMonth,
      },
    },
    _sum: {
      total: true,
    },
  });

  const currentRevenue = Number(thisMonthRevenueResult._sum.total ?? 0);

  const startoLastfMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endofLastMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const lastMonthRevenueResult = await prisma.invoice.aggregate({
    where: {
      businessId,
      status: "paid",
      createdAt: {
        gte: startoLastfMonth,
        lt: endofLastMonth,
      },
    },
    _sum: {
      total: true,
    },
  });

  const previousRevenue = Number(lastMonthRevenueResult._sum.total ?? 0);

  const revenueGrowthPercentage =
    previousRevenue === 0 ? 100 : (
      ((currentRevenue - previousRevenue) / previousRevenue) * 100
    );

  return {
    revenue: currentRevenue.toFixed(2),
    revenueGrowthPercentage: revenueGrowthPercentage.toFixed(1),
  };
};

export default getRevenueStats;
