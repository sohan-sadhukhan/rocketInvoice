import { auth } from "@/lib/auth";
import type { CreateProductInput } from "@/lib/zodSchema";
import { createProduct } from "@/server/product/createProduct";
import { getProducts } from "@/server/product/getProducts";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session)
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const cursor = request.nextUrl.searchParams.get("cursor");
    const result = await getProducts(cursor);
    return NextResponse.json({
      success: true,
      data: result.data,
      nextCursor: result.nextCursor,
    });
  } catch (error) {
    console.error("GET /api/products");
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
    const result = await createProduct(input as CreateProductInput);
    if (!result.success)
      return NextResponse.json(
        { message: "Invalid product." },
        { status: 400 },
      );
    return NextResponse.json(
      { success: true, data: result.data },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/products");
    return NextResponse.json(
      { message: "Couldn't create product. Please try again." },
      { status: 500 },
    );
  }
}
