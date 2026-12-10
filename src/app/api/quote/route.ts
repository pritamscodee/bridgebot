import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getReflectorQuote } from "@/lib/reflector";

export async function GET(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || "USDC";
  const to = searchParams.get("to") || "USD";
  const amount = Number(searchParams.get("amount") || "1");
  const quote = await getReflectorQuote({ from, to, amount });
  return NextResponse.json(quote);
}
