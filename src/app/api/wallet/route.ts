import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getAccountSummary, isValidStellarAddress } from "@/lib/stellar";

export async function GET(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const address = searchParams.get("address");
  if (!address) return NextResponse.json({ error: "address is required" }, { status: 400 });
  if (!isValidStellarAddress(address)) return NextResponse.json({ error: "Invalid Stellar address" }, { status: 400 });

  try {
    const summary = await getAccountSummary(address);
    return NextResponse.json(summary);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Failed to load wallet";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
