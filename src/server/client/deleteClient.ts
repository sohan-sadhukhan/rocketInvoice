"use server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/database/dbClient";
import { resourceIdSchema } from "@/lib/zodSchema";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

export const deleteClient = async (input: string) => {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return {
      success: false,
      error: "You must be signed in to delete a client.",
    };
  }

  const parsed = resourceIdSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid client." };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { currentBusinessId: true },
    });
    const loggedInUserCurrentBusinessId = user?.currentBusinessId;

    if (!loggedInUserCurrentBusinessId) {
      return {
        success: false,
        error: "You must select a business to delete a client.",
      };
    }

    const clientBusinessId = await prisma.client.findUnique({
      where: { id: parsed.data },
      select: { businessId: true },
    });

    if (
      !clientBusinessId ||
      clientBusinessId.businessId !== loggedInUserCurrentBusinessId
    ) {
      return {
        success: false,
        error: "You do not have permission to delete this client.",
      };
    }

    const result = await prisma.client.updateMany({
      where: {
        id: parsed.data,
        businessId: loggedInUserCurrentBusinessId,
        deletedAt: null,
        business: { userId: session.user.id, deletedAt: null },
      },
      data: { deletedAt: new Date() },
    });

    if (result.count === 0) {
      return {
        success: false,
        error: "Client not found or you do not have permission to delete it.",
      };
    }

    revalidatePath("/clients");
    return { success: true };
  } catch {
    return { success: false, error: "Something went wrong. Please try again." };
  }
};
