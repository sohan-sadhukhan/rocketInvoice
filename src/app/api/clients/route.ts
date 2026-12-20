import { auth } from "@/lib/auth";
import prisma from "@/lib/database/dbClient";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    // 1. Verify Better Auth session
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    // 2. Reject unauthenticated requests
    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const businessId = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { currentBusinessId: true },
    });

    // 3. Fetch only this user's clients
    const clients = await prisma.client.findMany({
      where: {
        businessId: businessId?.currentBusinessId ?? "",
      },
      orderBy: {
        name: "asc",
      },
    });

    // 4. Return JSON response
    return NextResponse.json({
      success: true,
      data: clients,
    });
  } catch (error) {
    console.error("GET /api/clients:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
