import { auth } from "@/lib/auth";
import prisma from "@/lib/database/dbClient";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { currentBusinessId: true },
    });

    if (!user?.currentBusinessId) {
      return NextResponse.json(
        { message: "No current business selected." },
        { status: 404 },
      );
    }

    const business = await prisma.business.findFirst({
      where: {
        id: user.currentBusinessId,
        userId: session.user.id,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        address: true,
        contactInformation: true,
        createdAt: true,
      },
    });

    if (!business) {
      return NextResponse.json(
        { message: "Business not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true, data: business });
  } catch (error) {
    console.error("GET /api/business/current");
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
