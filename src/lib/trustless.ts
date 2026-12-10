/**
 * Trustless Work escrow integration.
 *
 * Trustless Work provides non-custodial stablecoin escrow on Stellar/Soroban.
 * This module wraps the REST API flow used by the React SDK:
 * - create escrow (returns unsigned XDR)
 * - fund / approve / release milestones (returns unsigned XDR)
 * - query escrow status
 *
 * Resources:
 * - https://docs.trustlesswork.com
 * - https://docs.trustlesswork.com/trustless-work/escrow-react-sdk/getting-started
 */

export type EscrowType = "single-release" | "multi-release";

export type EscrowMilestone = {
  description: string;
  status?: "pending" | "approved" | "released";
  amount?: string;
};

export type CreateEscrowInput = {
  type: EscrowType;
  title: string;
  description: string;
  asset: "USDC" | "XLM" | string;
  amount: string;
  payer: string; // Stellar address (signer)
  receiver: string; // Stellar address
  platformAddress?: string;
  milestones: EscrowMilestone[];
};

const BASE_URL = process.env.TRUSTLESSWORK_API_URL || "https://dev.api.trustlesswork.com";
const API_KEY = process.env.NEXT_PUBLIC_TRUSTLESSWORK_API_KEY || "";

function headers() {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (API_KEY) h["x-api-key"] = API_KEY;
  return h;
}

async function twFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { ...headers(), ...(init?.headers as Record<string, string> | undefined) },
    cache: "no-store",
  });
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  if (!res.ok) {
    const err = data as { message?: string; error?: string } | null;
    const msg = err?.message || err?.error || `Trustless Work API error ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export async function createEscrow(input: CreateEscrowInput) {
  // Trustless Work API expects role addresses and milestone metadata.
  // We map our simplified input to the deployer endpoint payload.
  const payload = {
    signer: input.payer,
    engagementId: `bridgebot-${Date.now()}`,
    title: input.title,
    description: input.description,
    roles: {
      approver: input.payer,
      serviceProvider: input.receiver,
      platformAddress: input.platformAddress || input.payer,
      releaseSigner: input.payer,
      disputeResolver: input.payer,
      receiver: input.receiver,
    },
    amount: Number(input.amount),
    platformFee: 0,
    milestones: input.milestones.map((m) => ({
      description: m.description,
      status: m.status || "pending",
      ...(m.amount ? { amount: Number(m.amount) } : {}),
    })),
    trustline: {
      // USDC testnet placeholder; real deployment should use the configured trustline.
      address:
        input.asset === "USDC"
          ? "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA"
          : "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
      decimals: 10000000,
    },
  };

  const endpoint =
    input.type === "multi-release"
      ? "/deployer/multi-release"
      : "/deployer/single-release";

  return twFetch<{ unsignedTransaction: string; contractId?: string }>(endpoint, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fundEscrow(payload: {
  contractId: string;
  signer: string;
  amount: string;
}) {
  return twFetch<{ unsignedTransaction: string }>("/escrow/single-release/fund-escrow", {
    method: "POST",
    body: JSON.stringify({
      contractId: payload.contractId,
      signer: payload.signer,
      amount: Number(payload.amount),
    }),
  });
}

export async function releaseMilestone(payload: {
  contractId: string;
  signer: string;
  milestoneIndex: string;
  type?: EscrowType;
}) {
  const path =
    payload.type === "multi-release"
      ? "/escrow/multi-release/release-milestone-funds"
      : "/escrow/single-release/release-funds";
  return twFetch<{ unsignedTransaction: string }>(path, {
    method: "POST",
    body: JSON.stringify({
      contractId: payload.contractId,
      releaseSigner: payload.signer,
      milestoneIndex: payload.milestoneIndex,
    }),
  });
}

export async function getEscrow(params: { contractId: string; type?: EscrowType }) {
  const type = params.type || "single-release";
  return twFetch<unknown>(`/escrow/${type}/get-escrow?contractId=${encodeURIComponent(params.contractId)}&signer=`, {
    method: "GET",
  }).catch(() => null);
}

export function trustlessConfigured() {
  return Boolean(API_KEY);
}
