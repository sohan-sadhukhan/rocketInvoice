"use server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/database/dbClient";
import { ApiResponse } from "@/lib/types";
import { updateClientSchema, type UpdateClientInput } from "@/lib/zodSchema";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

export const updateClient = async (
  input: UpdateClientInput,
): Promise<ApiResponse<{ id: string }>> => {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return {
      success: false,
      error: "You must be signed in to update a client.",
    };
  }

  const parsed = updateClientSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { currentBusinessId: true },
    });
    const businessId = user?.currentBusinessId;

    if (!businessId) {
      return {
        success: false,
        error: "You must select a business to update a client.",
      };
    }

    const result = await prisma.client.updateMany({
      where: {
        id: parsed.data.id,
        businessId,
        deletedAt: null,
        business: { userId: session.user.id, deletedAt: null },
      },
      data: {
        name: parsed.data.name,
        address: parsed.data.address,
        contactInformation: parsed.data.contactInformation,
        gender: parsed.data.gender ?? null,
        birthdate: parsed.data.birthdate ?? null,
      },
    });

    if (result.count === 0) {
      return {
        success: false,
        error: "Client not found or you do not have permission to update it.",
      };
    }

    revalidatePath("/clients");

    return { success: true, data: { id: parsed.data.id } };
  } catch {
    return { success: false, error: "Something went wrong. Please try again." };
  }
};
