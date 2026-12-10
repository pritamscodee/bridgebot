import { tool } from "ai";
import { z } from "zod";
import { getReflectorQuote } from "./reflector";
import { buildPaymentXdr, explorerAccountUrl, getAccountSummary, isValidStellarAddress } from "./stellar";
import { createEscrow, getEscrow, releaseMilestone, trustlessConfigured } from "./trustless";

export function createAgentTools(context: { defaultSourceAddress?: string | null }) {
  return {
    get_wallet_summary: tool({
      description:
        "Get a Stellar wallet summary (balances and account status). Use when the user asks about their balance or wallet.",
      inputSchema: z.object({
        address: z.string().optional().describe("Stellar account address. Defaults to the connected wallet."),
      }),
      execute: async ({ address }) => {
        const addr = address || context.defaultSourceAddress;
        if (!addr) return { error: "No wallet address provided or connected." };
        if (!isValidStellarAddress(addr)) return { error: "Invalid Stellar address." };
        const summary = await getAccountSummary(addr);
        return { ...summary, explorerUrl: explorerAccountUrl(addr) };
      },
    }),

    get_fx_quote: tool({
      description:
        "Get an FX/price quote using the Reflector oracle (Soroban). Use for remittance conversion, 'how much is X worth', or USD value questions.",
      inputSchema: z.object({
        from: z.string().describe("Source asset/symbol, e.g. USDC, XLM, USD"),
        to: z.string().describe("Target asset/symbol, e.g. USD, PHP, NGN, EUR"),
        amount: z.number().positive().describe("Amount to convert"),
      }),
      execute: async ({ from, to, amount }) => {
        const quote = await getReflectorQuote({ from, to, amount });
        return quote;
      },
    }),

    build_payment: tool({
      description:
        "Build an unsigned Stellar payment transaction (XDR) for the user to review and sign with their wallet/passkey. NEVER submit or sign automatically.",
      inputSchema: z.object({
        from: z.string().optional().describe("Sender Stellar address. Defaults to connected wallet."),
        to: z.string().describe("Recipient Stellar address (G... or C...)"),
        amount: z.string().describe("Amount to send as a decimal string"),
        asset: z.string().default("USDC").describe("Asset code (XLM or USDC)"),
        memo: z.string().optional().describe("Optional memo"),
      }),
      execute: async ({ from, to, amount, asset, memo }) => {
        const source = from || context.defaultSourceAddress;
        if (!source) return { error: "No source wallet connected." };
        const built = await buildPaymentXdr({
          source,
          destination: to,
          amount,
          asset,
          memo,
        });
        return {
          ...built,
          requiresSignature: true,
          nextStep: "Review the summary, then sign with your connected passkey smart wallet (or Freighter) and submit.",
        };
      },
    }),

    create_escrow: tool({
      description:
        "Create a Trustless Work escrow (milestone-based) and return an unsigned transaction for signing. Use for 'lock funds', 'escrow', or freelancer/merchant payment protection.",
      inputSchema: z.object({
        type: z.enum(["single-release", "multi-release"]).default("single-release"),
        title: z.string().describe("Short escrow title"),
        description: z.string().describe("What the escrow is for"),
        asset: z.string().default("USDC"),
        amount: z.string().describe("Total amount"),
        payer: z.string().optional().describe("Payer wallet address (defaults to connected wallet)"),
        receiver: z.string().describe("Receiver wallet address"),
        milestones: z.array(z.object({ description: z.string(), amount: z.string().optional() })).min(1),
      }),
      execute: async ({ type, title, description, asset, amount, payer, receiver, milestones }) => {
        const signer = payer || context.defaultSourceAddress;
        if (!signer) return { error: "No payer wallet connected." };
        if (!trustlessConfigured()) {
          return {
            error: "Trustless Work API key not configured.",
            hint: "Set NEXT_PUBLIC_TRUSTLESSWORK_API_KEY in .env. See https://docs.trustlesswork.com",
            demo: {
              type,
              title,
              description,
              asset,
              amount,
              payer: signer,
              receiver,
              milestones,
              status: "draft",
              note: "Escrow payload prepared; configure Trustless Work API key to deploy on testnet.",
            },
          };
        }
        const result = await createEscrow({ type, title, description, asset, amount, payer: signer, receiver, milestones });
        return { ...result, requiresSignature: true, type, title, amount, asset, receiver };
      },
    }),

    get_escrow_status: tool({
      description: "Get the status of a Trustless Work escrow by contract ID.",
      inputSchema: z.object({
        contractId: z.string().describe("Escrow contract ID"),
        type: z.enum(["single-release", "multi-release"]).default("single-release"),
      }),
      execute: async ({ contractId, type }) => {
        const escrow = await getEscrow({ contractId, type });
        if (!escrow) return { error: "Escrow not found or Trustless Work not configured.", contractId };
        return escrow;
      },
    }),

    release_escrow_milestone: tool({
      description:
        "Build an unsigned milestone-release transaction for a Trustless Work escrow. Requires signer confirmation.",
      inputSchema: z.object({
        contractId: z.string(),
        milestoneIndex: z.string().default("0"),
        signer: z.string().optional(),
        type: z.enum(["single-release", "multi-release"]).default("single-release"),
      }),
      execute: async ({ contractId, milestoneIndex, signer, type }) => {
        const s = signer || context.defaultSourceAddress;
        if (!s) return { error: "No signer wallet connected." };
        if (!trustlessConfigured()) return { error: "Trustless Work API key not configured." };
        const result = await releaseMilestone({ contractId, milestoneIndex, signer: s, type });
        return { ...result, requiresSignature: true, contractId, milestoneIndex };
      },
    }),
  };
}
