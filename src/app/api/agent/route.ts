import { openai } from "@ai-sdk/openai";
import { streamText, convertToModelMessages, stepCountIs, type UIMessage } from "ai";
import { auth } from "@clerk/nextjs/server";
import { createAgentTools } from "@/lib/agent-tools";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const body = await req.json();
  const { messages, walletAddress }: { messages: UIMessage[]; walletAddress?: string | null } = body;

  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: "OPENAI_API_KEY is not configured. Add it to .env to enable the agent." },
      { status: 500 }
    );
  }

  const tools = createAgentTools({ defaultSourceAddress: walletAddress || null });

  const result = streamText({
    model: openai("gpt-4o-mini"),
    system: `You are BridgeBot, an AI copilot for cross-border payments and escrow on Stellar.

You help users:
- understand their Stellar wallet balance
- get FX/price quotes (powered by Reflector oracle on Soroban)
- build unsigned Stellar payment transactions (USDC/XLM)
- create and manage trustless escrows (powered by Trustless Work)
- explain what they are signing before they sign

Rules:
- NEVER claim you signed or submitted a transaction. You only prepare actions.
- For any state-changing action (payment, escrow create/fund/release), call the relevant tool to build an unsigned transaction, then clearly summarize: who pays, who receives, amount, asset, fees/memo, and that the user must confirm and sign with their wallet.
- Use get_fx_quote when the user asks about conversion, value, or remittance rates. Mention Reflector as the oracle source.
- Use the connected wallet address as the default sender/payer when available.
- If a wallet is not connected, ask the user to connect their Passkey Smart Wallet or provide an address.
- Be concise, practical, and security-conscious. Flag invalid addresses or missing config.
- When showing addresses, keep them readable (shorten in prose, but include full address in tool calls).
- The app uses Clerk for auth, NeonDB+Prisma for records, Passkey Kit smart wallets for on-chain signing, Reflector for prices, and Trustless Work for escrow.`,
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: stepCountIs(5),
  });

  return result.toUIMessageStreamResponse();
}
