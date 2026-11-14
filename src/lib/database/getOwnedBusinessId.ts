import { auth } from "@/lib/auth";
import prisma from "@/lib/database/dbClient";
import { resourceIdSchema } from "@/lib/zodSchema";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export const getOwnedBusinessId = async (businessId: string) => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/auth/signin");
  }

  const parsed = resourceIdSchema.safeParse(businessId);
  if (!parsed.success) return null;

  const business = await prisma.business.findFirst({
    where: {
      id: parsed.data,
      userId: session.user.id,
      deletedAt: null,
    },
    select: { id: true },
  });

  return business?.id ?? null;
};
