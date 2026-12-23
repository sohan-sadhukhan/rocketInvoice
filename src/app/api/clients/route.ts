import { auth } from "@/lib/auth";
import { getClients } from "@/server/client/getClients";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const cursor = request.nextUrl.searchParams.get("cursor");
    const result = await getClients(cursor);

    return NextResponse.json({
      success: true,
      data: result.data,
      nextCursor: result.nextCursor,
    });
  } catch (error) {
    console.error("GET /api/clients:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
