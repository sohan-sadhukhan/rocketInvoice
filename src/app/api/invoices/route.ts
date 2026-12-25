import { auth } from "@/lib/auth";
import type { CreateInvoiceInput } from "@/lib/zodSchema";
import { createInvoice } from "@/server/invoice/createInvoice";
import { getInvoices } from "@/server/invoice/getInvoices";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session)
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const cursor = request.nextUrl.searchParams.get("cursor");
    const result = await getInvoices(cursor);
    return NextResponse.json({
      success: true,
      data: result.data,
      nextCursor: result.nextCursor,
    });
  } catch (error) {
    console.error("GET /api/invoices");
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
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      return NextResponse.json(
        { message: "Invalid invoice details." },
        { status: 400 },
      );
    const input = raw as Record<string, unknown>;
    const invoiceDate = new Date(String(input.invoiceDate ?? ""));
    if (Number.isNaN(invoiceDate.getTime()))
      return NextResponse.json(
        { message: "Enter a valid invoice date." },
        { status: 400 },
      );
    const result = await createInvoice({
      ...input,
      invoiceDate,
    } as CreateInvoiceInput);
    if (!result.success)
      return NextResponse.json(
        { message: "Invalid invoice." },
        { status: 400 },
      );
    return NextResponse.json(
      { success: true, data: result.data },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/invoices");
    return NextResponse.json(
      { message: "Couldn't create invoice. Please try again." },
      { status: 500 },
    );
  }
}
