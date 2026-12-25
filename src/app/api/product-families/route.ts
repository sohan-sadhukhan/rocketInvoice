import { auth } from "@/lib/auth";
import type { CreateProductFamilyInput } from "@/lib/zodSchema";
import { createProductFamily } from "@/server/product/createProductFamily";
import { getProductFamilies } from "@/server/product/getProductFamilies";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session)
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const cursor = request.nextUrl.searchParams.get("cursor");
    const result = await getProductFamilies(cursor);
    return NextResponse.json({
      success: true,
      data: result.data,
      nextCursor: result.nextCursor,
    });
  } catch (error) {
    console.error("GET /api/product-families");
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session)
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const input = await request.json().catch(() => null);
    const result = await createProductFamily(input as CreateProductFamilyInput);
    if (!result.success)
      return NextResponse.json(
        { message: "Invalid product family." },
        { status: 400 },
      );
    return NextResponse.json(
      { success: true, data: result.data },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/product-families");
    return NextResponse.json(
      { message: "Couldn't create product family. Please try again." },
      { status: 500 },
    );
  }
}
