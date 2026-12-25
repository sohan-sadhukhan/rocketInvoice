import { auth } from "@/lib/auth";
import prisma from "@/lib/database/dbClient";
import { createBusinessSchema } from "@/lib/zodSchema";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = createBusinessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          message:
            parsed.error.issues[0]?.message ?? "Invalid business details.",
        },
        { status: 400 },
      );
    }

    const business = await prisma.$transaction(async (transaction) => {
      const created = await transaction.business.create({
        data: { ...parsed.data, userId: session.user.id },
        select: {
          id: true,
          name: true,
          address: true,
          contactInformation: true,
          createdAt: true,
        },
      });
      await transaction.user.update({
        where: { id: session.user.id },
        data: { currentBusinessId: created.id },
      });
      return created;
    });

    return NextResponse.json(
      { success: true, data: business },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/business");
    return NextResponse.json(
      { message: "Couldn't create business. Please try again." },
      { status: 500 },
    );
  }
}
