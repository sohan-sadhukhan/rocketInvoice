import { auth } from "@/lib/auth";
import type { CreateClientInput } from "@/lib/zodSchema";
import { createClient } from "@/server/client/createClient";
import { getClients } from "@/server/client/getClients";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session)
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const cursor = request.nextUrl.searchParams.get("cursor");
    const result = await getClients(cursor);
    return NextResponse.json({
      success: true,
      data: result.data,
      nextCursor: result.nextCursor,
    });
  } catch (error) {
    console.error("GET /api/clients");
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
        { message: "Invalid client details." },
        { status: 400 },
      );
    const input = raw as Record<string, unknown>;
    let birthdate: Date | undefined;
    if (input.birthdate !== undefined) {
      birthdate = new Date(String(input.birthdate));
      if (Number.isNaN(birthdate.getTime()))
        return NextResponse.json(
          { message: "Enter a valid date of birth." },
          { status: 400 },
        );
    }
    const result = await createClient({
      ...input,
      birthdate,
    } as CreateClientInput);
    if (!result.success)
      return NextResponse.json({ message: "Invalid client." }, { status: 400 });
    return NextResponse.json(
      { success: true, data: result.data },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/clients");
    return NextResponse.json(
      { message: "Couldn't create client. Please try again." },
      { status: 500 },
    );
  }
}
