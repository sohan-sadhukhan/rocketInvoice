import { auth } from "@/lib/auth";
import prisma from "@/lib/database/dbClient";
import { createTaxRateSchema } from "@/lib/zodSchema";
import { getTaxRates } from "@/server/taxrate/getTaxRates";
import { Prisma } from "@generated/prisma/client";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const cursor = request.nextUrl.searchParams.get("cursor");
    const result = await getTaxRates(cursor);

    return NextResponse.json({
      success: true,
      data: result.data,
      nextCursor: result.nextCursor,
    });
  } catch (error) {
    console.error("GET /api/tax-rates:");
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = createTaxRateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid tax rate." },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { currentBusinessId: true },
    });
    if (!user?.currentBusinessId) {
      return NextResponse.json(
        { message: "Select a business before adding tax rates." },
        { status: 409 },
      );
    }

    const business = await prisma.business.findFirst({
      where: {
        id: user.currentBusinessId,
        userId: session.user.id,
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!business) {
      return NextResponse.json(
        { message: "Business not found." },
        { status: 404 },
      );
    }

    const taxRate = await prisma.taxRate.create({
      data: {
        name: parsed.data.name,
        percent: new Prisma.Decimal(parsed.data.percent),
        businessId: business.id,
      },
      select: { id: true, name: true, percent: true, createdAt: true },
    });

    return NextResponse.json(
      {
        success: true,
        data: { ...taxRate, percent: taxRate.percent.toString() },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/tax-rates:");
    return NextResponse.json(
      { message: "Couldn't create tax rate. Please try again." },
      { status: 500 },
    );
  }
}
