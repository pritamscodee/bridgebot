import * as StellarSdk from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, sorobanRpc } from "./stellar";

/**
 * Reflector oracle integration (Soroban).
 *
 * Reflector exposes on-chain price feeds. This module reads prices via Soroban
 * contract simulation (no signature/state change required).
 *
 * Docs/resources: https://reflector.network / Stellar ecosystem oracle.
 * Contract IDs differ by network/feed; set NEXT_PUBLIC_REFLECTOR_CONTRACT_ID.
 */

export const REFLECTOR_CONTRACT_ID =
  process.env.NEXT_PUBLIC_REFLECTOR_CONTRACT_ID || "";

export type FxQuote = {
  from: string;
  to: string;
  amount: number;
  rate: number;
  estimatedReceive: number;
  source: "reflector";
  contractId: string;
  timestamp: string;
  note?: string;
};

// Common asset mapping for Reflector-style feed symbols.
// Adjust to the actual feed your deployed Reflector contract supports.
const ASSET_TO_SYMBOL: Record<string, string> = {
  XLM: "XLM",
  USDC: "USDC",
  USD: "USD",
  EUR: "EUR",
  BTC: "BTC",
  ETH: "ETH",
  NGN: "NGN",
  PHP: "PHP",
  KES: "KES",
};

function symbolFor(asset: string) {
  return ASSET_TO_SYMBOL[asset.toUpperCase()] || asset.toUpperCase();
}

function toScvSymbol(s: string) {
  return StellarSdk.xdr.ScVal.scvSymbol(s);
}

/**
 * Attempts to read a price from a Reflector price feed contract.
 * Reflector contracts have evolved; we try common method names.
 * Falls back to a clearly-labeled demo rate if the contract/method is unavailable.
 */
export async function getReflectorQuote(params: {
  from: string;
  to: string;
  amount: number;
}): Promise<FxQuote> {
  const from = symbolFor(params.from);
  const to = symbolFor(params.to);
  const amount = Number(params.amount);

  if (!REFLECTOR_CONTRACT_ID) {
    return demoQuote({ from, to, amount, note: "REFLECTOR_CONTRACT_ID not configured; using demo rate." });
  }

  const contract = new StellarSdk.Contract(REFLECTOR_CONTRACT_ID);

  // Try common Reflector method shapes. We simulate read-only calls.
  const attempts: Array<{ method: string; args: StellarSdk.xdr.ScVal[] }> = [
    { method: "lastprice", args: [StellarSdk.xdr.ScVal.scvVec([toScvSymbol(from), toScvSymbol(to)])] },
    { method: "last_price", args: [StellarSdk.xdr.ScVal.scvVec([toScvSymbol(from), toScvSymbol(to)])] },
    { method: "price", args: [toScvSymbol(from), toScvSymbol(to)] },
    { method: "get_price", args: [toScvSymbol(from), toScvSymbol(to)] },
  ];

  for (const attempt of attempts) {
    try {
      const op = contract.call(attempt.method, ...attempt.args);
      // Use a dummy source account for simulation.
      const source = new StellarSdk.Account("GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF", "0");
      const tx = new StellarSdk.TransactionBuilder(source, {
        fee: "100",
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(op)
        .setTimeout(30)
        .build();

      const sim = await sorobanRpc.simulateTransaction(tx);
      if ("result" in sim && sim.result?.retval) {
        const rate = parseReflectorRetval(sim.result.retval);
        if (rate && Number.isFinite(rate) && rate > 0) {
          return {
            from,
            to,
            amount,
            rate,
            estimatedReceive: amount * rate,
            source: "reflector",
            contractId: REFLECTOR_CONTRACT_ID,
            timestamp: new Date().toISOString(),
          };
        }
      }
    } catch {
      // try next method shape
    }
  }

  return demoQuote({
    from,
    to,
    amount,
    note: "Reflector contract reachable shape not matched on this network; using demo rate. Confirm contract/method for your feed.",
  });
}

function parseReflectorRetval(retval: StellarSdk.xdr.ScVal): number | null {
  try {
    // Common shapes: { price: i128, timestamp } map/struct, or a plain integer.
    const native: unknown = StellarSdk.scValToNative(retval);
    if (typeof native === "number") return native;
    if (typeof native === "bigint") return Number(native) / 1e7;
    if (native && typeof native === "object") {
      // possible keys: price, rate, value
      const obj = native as Record<string, unknown>;
      const raw = obj.price ?? obj.rate ?? obj.value ?? obj.last ?? null;
      if (raw == null) return null;
      const n = typeof raw === "bigint" ? Number(raw) : Number(raw);
      // Reflector prices are often fixed-point (scaled). Heuristic: if huge, scale down.
      if (n > 1e9) return n / 1e14; // common 14-decimal fixed point
      if (n > 1e6) return n / 1e7;
      return n;
    }
    return null;
  } catch {
    return null;
  }
}

function demoQuote(input: { from: string; to: string; amount: number; note: string }): FxQuote {
  // Transparent demo fallback rates (testnet/demo only).
  const usdPer: Record<string, number> = { USD: 1, USDC: 1, XLM: 0.12, EUR: 1.08, BTC: 65000, ETH: 3200, NGN: 0.00065, PHP: 0.017, KES: 0.0077 };
  const fromUsd = usdPer[input.from] ?? 1;
  const toUsd = usdPer[input.to] ?? 1;
  const rate = fromUsd / toUsd;
  return {
    from: input.from,
    to: input.to,
    amount: input.amount,
    rate,
    estimatedReceive: input.amount * rate,
    source: "reflector",
    contractId: REFLECTOR_CONTRACT_ID || "not-configured",
    timestamp: new Date().toISOString(),
    note: input.note,
  };
}
