import * as StellarSdk from "@stellar/stellar-sdk";

export const STELLAR_NETWORK = (process.env.NEXT_PUBLIC_STELLAR_NETWORK || "testnet") as
  | "testnet"
  | "mainnet";

export const STELLAR_RPC_URL =
  process.env.NEXT_PUBLIC_STELLAR_RPC_URL || "https://soroban-testnet.stellar.org";

export const STELLAR_HORIZON_URL =
  process.env.NEXT_PUBLIC_STELLAR_HORIZON_URL || "https://horizon-testnet.stellar.org";

export const NETWORK_PASSPHRASE =
  process.env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE || StellarSdk.Networks.TESTNET;

export const horizon = new StellarSdk.Horizon.Server(STELLAR_HORIZON_URL);
export const sorobanRpc = new StellarSdk.rpc.Server(STELLAR_RPC_URL);

export type WalletBalance = {
  asset: string;
  balance: string;
  issuer?: string;
};

type HorizonBalanceLine = {
  asset_type: string;
  balance: string;
  asset_code?: string;
  asset_issuer?: string;
};

export async function getAccountBalances(address: string): Promise<WalletBalance[]> {
  const account = await horizon.loadAccount(address);
  return (account.balances as HorizonBalanceLine[]).map((b) => {
    if (b.asset_type === "native") return { asset: "XLM", balance: b.balance };
    return { asset: b.asset_code || "UNKNOWN", balance: b.balance, issuer: b.asset_issuer };
  });
}

export async function getAccountSummary(address: string) {
  try {
    const [account, balances] = await Promise.all([
      horizon.loadAccount(address),
      getAccountBalances(address),
    ]);
    return {
      address,
      sequence: account.sequence,
      balances,
      subentryCount: account.subentry_count,
    };
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status;
    if (status === 404) {
      return { address, exists: false, balances: [], sequence: "0", subentryCount: 0 };
    }
    throw err;
  }
}

export function isValidStellarAddress(address: string) {
  try {
    return (
      StellarSdk.StrKey.isValidEd25519PublicKey(address) ||
      StellarSdk.StrKey.isValidContract(address)
    );
  } catch {
    return false;
  }
}

export function toStroops(amount: string) {
  // XLM uses 7 decimals (stroops)
  return StellarSdk.nativeToScVal(Math.round(Number(amount) * 10_000_000), { type: "i128" });
}

export function parseAsset(asset: string, issuer?: string) {
  if (asset === "XLM" || asset === "native") return StellarSdk.Asset.native();
  if (!issuer) throw new Error(`Issuer required for non-native asset ${asset}`);
  return new StellarSdk.Asset(asset, issuer);
}

export async function buildPaymentXdr(params: {
  source: string;
  destination: string;
  amount: string;
  asset?: string;
  issuer?: string;
  memo?: string;
}) {
  const { source, destination, amount, asset = "XLM", issuer, memo } = params;
  if (!isValidStellarAddress(destination)) {
    throw new Error("Invalid destination Stellar address");
  }
  const account = await horizon.loadAccount(source);
  const fee = await horizon.fetchBaseFee().catch(() => 100);

  let txBuilder = new StellarSdk.TransactionBuilder(account, {
    fee: String(Math.max(fee, 100)),
    networkPassphrase: NETWORK_PASSPHRASE,
  }).addOperation(
    StellarSdk.Operation.payment({
      destination,
      asset: parseAsset(asset, issuer),
      amount: String(amount),
    })
  );

  if (memo) txBuilder = txBuilder.addMemo(StellarSdk.Memo.text(memo.slice(0, 28)));
  txBuilder = txBuilder.setTimeout(120);

  const tx = txBuilder.build();
  return {
    xdr: tx.toXDR(),
    networkPassphrase: NETWORK_PASSPHRASE,
    summary: {
      kind: "payment",
      from: source,
      to: destination,
      amount,
      asset,
      memo: memo || null,
      fee: tx.fee,
    },
  };
}

export async function submitSignedXdr(signedXdr: string) {
  const tx = StellarSdk.TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  const result = await horizon.submitTransaction(tx);
  return {
    hash: result.hash,
    ledger: result.ledger,
    successful: result.successful,
    explorerUrl: explorerTxUrl(result.hash),
  };
}

export function explorerTxUrl(hash: string) {
  const base = "https://stellar.expert/explorer";
  const net = STELLAR_NETWORK === "mainnet" ? "public" : "testnet";
  return `${base}/${net}/tx/${hash}`;
}

export function explorerAccountUrl(address: string) {
  const base = "https://stellar.expert/explorer";
  const net = STELLAR_NETWORK === "mainnet" ? "public" : "testnet";
  return `${base}/${net}/account/${address}`;
}

export function shortAddress(addr: string, chars = 5) {
  if (!addr) return "";
  return `${addr.slice(0, chars)}…${addr.slice(-chars)}`;
}
