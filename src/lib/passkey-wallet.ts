/**
 * Passkey Kit / Smart Wallet integration scaffold.
 *
 * This module shows how BridgeBot connects app auth (Clerk) to on-chain
 * smart-wallet control (Passkey Kit) on Stellar/Soroban.
 *
 * Real flow:
 * 1. User signs into the web app with Clerk.
 * 2. User creates/connects a Stellar smart wallet via Passkey Kit (WebAuthn).
 * 3. Agent builds unsigned XDR.
 * 4. Passkey wallet signs XDR with device passkey.
 * 5. Signed tx is submitted to Horizon/Soroban RPC.
 *
 * Resources:
 * - https://github.com/stellar/passkey-kit
 * - https://developers.stellar.org/docs/build/smart-contracts/overview
 */

export type PasskeyWalletState = {
  connected: boolean;
  contractId?: string;
  keyId?: string;
  credentialId?: string;
};

type PasskeyKitLike = {
  contractId?: string;
  connectWallet: () => Promise<{ contractId?: string; keyId?: string } | void>;
  sign: (xdr: string) => Promise<{ toXDR?: () => string } | string>;
};

type PasskeyKitConstructor = new (config: {
  rpcUrl: string;
  networkPassphrase: string;
  walletWasmHash: string;
}) => PasskeyKitLike;

type PasskeyKitModule = {
  PasskeyKit?: PasskeyKitConstructor;
  default?: PasskeyKitConstructor;
};

export function getPasskeyKitConfig() {
  return {
    rpcUrl: process.env.NEXT_PUBLIC_STELLAR_RPC_URL || "https://soroban-testnet.stellar.org",
    networkPassphrase:
      process.env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE || "Test SDF Network ; September 2015",
    walletWasmHash: process.env.NEXT_PUBLIC_WALLET_WASM_HASH || "",
    launchtubeUrl: process.env.NEXT_PUBLIC_LAUNCHTUBE_URL || "",
    launchtubeJwt: process.env.NEXT_PUBLIC_LAUNCHTUBE_JWT || "",
  };
}

async function loadPasskeyKit(config: ReturnType<typeof getPasskeyKitConfig>) {
  const mod = (await import("passkey-kit")) as unknown as PasskeyKitModule;
  const PasskeyKit = mod.PasskeyKit || mod.default;
  if (!PasskeyKit) throw new Error("PasskeyKit export not found");
  return new PasskeyKit({
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
    walletWasmHash: config.walletWasmHash,
  });
}

/**
 * Browser-only: create/connect a passkey smart wallet.
 * Call from a client component after user gesture.
 */
export async function connectPasskeyWallet(): Promise<PasskeyWalletState> {
  if (typeof window === "undefined") throw new Error("Passkey wallet must run in browser");

  const config = getPasskeyKitConfig();
  if (!config.walletWasmHash) {
    // Safe fallback for demo mode when WASM hash/env is not set.
    return { connected: false };
  }

  // Dynamic import avoids SSR issues.
  const kit = await loadPasskeyKit(config);

  // connectWallet() triggers WebAuthn; createWallet() registers a new one.
  const result = await kit.connectWallet();
  return {
    connected: true,
    contractId: result?.contractId || kit.contractId,
    keyId: result?.keyId,
  };
}

export async function signWithPasskeyWallet(xdr: string): Promise<string> {
  if (typeof window === "undefined") throw new Error("Passkey wallet must run in browser");
  const config = getPasskeyKitConfig();
  if (!config.walletWasmHash) throw new Error("NEXT_PUBLIC_WALLET_WASM_HASH not configured");

  const kit = await loadPasskeyKit(config);
  await kit.connectWallet();
  const signed = await kit.sign(xdr);
  if (typeof signed === "string") return signed;
  return signed?.toXDR?.() || xdr;
}
