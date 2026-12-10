"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { UserButton, useUser } from "@clerk/nextjs";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft, ArrowUpRight, Bot, CheckCircle2, Copy, Loader2, Orbit, RefreshCw,
  Send, Shield, Wallet, AlertCircle, Plus, CircleDollarSign, Landmark, ArrowRight,
} from "lucide-react";

type Balance = { asset: string; balance: string; issuer?: string };
type WalletSummary = { address: string; exists?: boolean; balances: Balance[] };

function short(addr: string, n = 5) {
  if (!addr) return "";
  return addr.length > n * 2 + 1 ? `${addr.slice(0, n)}…${addr.slice(-n)}` : addr;
}
function explorerAccountUrl(address: string) {
  return `https://stellar.expert/explorer/testnet/account/${address}`;
}

const SUGGESTIONS = [
  { icon: CircleDollarSign, label: "Quote FX", desc: "Get a Reflector price quote", prompt: "Quote 100 USDC to PHP using Reflector and explain the source." },
  { icon: Wallet, label: "Wallet balance", desc: "Check the connected account", prompt: "What is my wallet balance?" },
  { icon: Send, label: "Draft payment", desc: "Build an unsigned XDR", prompt: "Build an unsigned payment of 10 USDC to GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF with memo demo." },
  { icon: Landmark, label: "Create escrow", desc: "Trustless Work milestone", prompt: "Create a single-release escrow of 50 USDC for a freelancer milestone to GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF." },
];

function MD({ text }: { text: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
      p: ({children}) => <p className="mb-3 last:mb-0 leading-7">{children}</p>,
      ul: ({children}) => <ul className="mb-3 ml-5 list-disc space-y-1.5 last:mb-0">{children}</ul>,
      ol: ({children}) => <ol className="mb-3 ml-5 list-decimal space-y-1.5 last:mb-0">{children}</ol>,
      li: ({children}) => <li className="leading-7">{children}</li>,
      strong: ({children}) => <strong className="font-semibold text-[#18251d]">{children}</strong>,
      a: ({href,children}) => <a href={href} target="_blank" rel="noreferrer" className="text-[#2f5a44] underline underline-offset-2">{children}</a>,
      code: ({children, className}) => className?.includes("language-")
        ? <code className="block overflow-x-auto rounded-xl bg-[#171a16] p-4 text-[12px] leading-6 text-[#f4f1ea]">{children}</code>
        : <code className="rounded-md bg-[#ece7db] px-1.5 py-0.5 text-[12px]">{children}</code>,
      pre: ({children}) => <pre className="mb-3 overflow-x-auto last:mb-0">{children}</pre>,
      h1: ({children}) => <h3 className="mb-2 mt-4 font-['Cabinet_Grotesk',sans-serif] text-xl font-800 tracking-[-0.02em]">{children}</h3>,
      h2: ({children}) => <h3 className="mb-2 mt-4 font-['Cabinet_Grotesk',sans-serif] text-lg font-700 tracking-[-0.02em]">{children}</h3>,
      h3: ({children}) => <h4 className="mb-2 mt-3 font-['Cabinet_Grotesk',sans-serif] text-base font-700">{children}</h4>,
      blockquote: ({children}) => <blockquote className="my-3 border-l-2 border-[#b9c4ae] pl-4 text-[#5a5e55]">{children}</blockquote>,
    }}>{text}</ReactMarkdown>
  );
}

export default function DashboardPage() {
  const { user } = useUser();
  const [walletAddress, setWalletAddress] = useState("");
  const [walletInput, setWalletInput] = useState("");
  const [summary, setSummary] = useState<WalletSummary | null>(null);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/agent", body: { walletAddress: walletAddress || null } }), [walletAddress]);
  const { messages, sendMessage, status, error, stop, setMessages } = useChat({ transport });
  const isBusy = status === "submitted" || status === "streaming";

  useEffect(() => {
    const saved = localStorage.getItem("bridgebot_wallet");
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate saved wallet after mount
      setWalletAddress(saved);
      setWalletInput(saved);
    }
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, status]);

  async function loadWallet(address: string) {
    if (!address) return;
    setLoadingWallet(true); setWalletError(null);
    try {
      const res = await fetch(`/api/wallet?address=${encodeURIComponent(address)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load wallet");
      setSummary(data);
    } catch (e: unknown) {
      setWalletError(e instanceof Error ? e.message : "Failed to load wallet");
      setSummary(null);
    }
    finally { setLoadingWallet(false); }
  }
  useEffect(() => {
    if (!walletAddress) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch wallet summary when address changes
    void loadWallet(walletAddress);
  }, [walletAddress]);

  function connectWallet() {
    const addr = walletInput.trim(); if (!addr) return;
    setWalletAddress(addr); localStorage.setItem("bridgebot_wallet", addr);
    setNotice("Wallet connected. The agent will use it as the default sender.");
    setTimeout(() => setNotice(null), 2200);
  }
  function disconnectWallet() { setWalletAddress(""); setWalletInput(""); setSummary(null); localStorage.removeItem("bridgebot_wallet"); }
  async function onSend(text?: string) { const value = (text ?? input).trim(); if (!value || isBusy) return; setInput(""); await sendMessage({ text: value }); }
  async function copy(text: string) { await navigator.clipboard.writeText(text); setNotice("Copied"); setTimeout(() => setNotice(null), 1200); }

  return (
    <main className="min-h-screen bg-[#f4f1ea] text-[#171a16]">
      <div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6">
        {/* Top bar */}
        <div className="flex items-center justify-between rounded-2xl border border-[#d8d2c6] bg-[#fbf8f2] px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="grid h-10 w-10 place-items-center rounded-xl border border-[#d8d2c6] bg-[#f4f1ea] text-[#18251d] hover:bg-[#ece7db]"><ArrowLeft className="h-4 w-4" /></Link>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#18251d] text-[#f4f1ea]"><Orbit className="h-5 w-5" /></div>
            <div>
              <p className="font-['Cabinet_Grotesk',sans-serif] text-lg font-800 leading-none tracking-[-0.02em]">BridgeBot</p>
              <p className="mt-1 text-[11px] tracking-[0.14em] text-[#6a6f63] uppercase">Agent workspace</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-[#d8d2c6] bg-[#f4f1ea] px-3 py-2 text-xs text-[#5a5e55] md:flex">
              <span className={`h-2 w-2 rounded-full ${walletAddress ? "bg-[#5b8a67]" : "bg-[#c8c1b4]"}`} />
              {walletAddress ? short(walletAddress, 6) : "No wallet"}
            </div>
            <UserButton />
          </div>
        </div>

        {notice && <div className="mt-3 rounded-xl border border-[#d7dfc9] bg-[#eef3e8] px-4 py-3 text-sm text-[#3d5a47]">{notice}</div>}

        <div className="mt-4 grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
          {/* Sidebar */}
          <div className="space-y-4">
            <div className="rounded-[1.5rem] border border-[#d8d2c6] bg-[#fbf8f2] p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6a6f63]">Wallet</p>
                  <h2 className="mt-2 font-['Cabinet_Grotesk',sans-serif] text-2xl font-800 tracking-[-0.03em]">Connect account</h2>
                </div>
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#ece7db] text-[#18251d]"><Wallet className="h-5 w-5" /></div>
              </div>
              <p className="mt-3 text-sm leading-7 text-[#5a5e55]">Paste a Stellar address. BridgeBot prepares unsigned actions; you sign.</p>
              <div className="mt-4 space-y-2">
                <input value={walletInput} onChange={(e) => setWalletInput(e.target.value)} placeholder="G... or C... address"
                  className="w-full rounded-xl border border-[#d8d2c6] bg-[#f4f1ea] px-4 py-3 text-sm text-[#171a16] outline-none placeholder:text-[#8d9187] focus:border-[#8ea091] focus:ring-2 focus:ring-[#dbe5d6]" />
                <div className="flex gap-2">
                  <button onClick={connectWallet} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#18251d] px-4 py-3 text-sm font-medium text-[#f4f1ea] hover:bg-[#2a3a31]">
                    Connect <ArrowRight className="h-4 w-4" />
                  </button>
                  {walletAddress && <button onClick={disconnectWallet} className="rounded-xl border border-[#d8d2c6] px-4 py-3 text-sm font-medium text-[#5a5e55] hover:bg-[#f4f1ea]">Disconnect</button>}
                </div>
              </div>
              {walletAddress && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#ece7db] px-3 py-2.5 text-xs">
                  <span className="truncate font-mono text-[#4d564d]">{short(walletAddress, 10)}</span>
                  <div className="flex items-center gap-2 text-[#5a5e55]">
                    <button onClick={() => copy(walletAddress)} className="hover:text-[#18251d]"><Copy className="h-3.5 w-3.5" /></button>
                    <a href={explorerAccountUrl(walletAddress)} target="_blank" rel="noreferrer" className="hover:text-[#18251d]"><ArrowUpRight className="h-3.5 w-3.5" /></a>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-[1.5rem] border border-[#d8d2c6] bg-[#fbf8f2] p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6a6f63]">Balances</p>
                  <h2 className="mt-2 font-['Cabinet_Grotesk',sans-serif] text-2xl font-800 tracking-[-0.03em]">Snapshot</h2>
                </div>
                <button onClick={() => walletAddress && loadWallet(walletAddress)} className="grid h-10 w-10 place-items-center rounded-xl border border-[#d8d2c6] bg-[#f4f1ea] text-[#5a5e55] hover:bg-[#ece7db]">
                  <RefreshCw className={`h-4 w-4 ${loadingWallet ? "animate-spin" : ""}`} />
                </button>
              </div>
              <div className="mt-4">
                {!walletAddress && <div className="rounded-xl border border-dashed border-[#d8d2c6] bg-[#f4f1ea] px-4 py-6 text-sm leading-7 text-[#6a6f63]">Connect a wallet to load balances from Stellar testnet.</div>}
                {loadingWallet && <div className="flex items-center gap-2 px-1 py-4 text-sm text-[#5a5e55]"><Loader2 className="h-4 w-4 animate-spin" /> Loading balances...</div>}
                {walletError && <div className="rounded-xl bg-[#fff5f3] px-4 py-3 text-sm text-[#9a4a3a]">{walletError}</div>}
                {summary && !loadingWallet && (
                  <div className="space-y-2">
                    {summary.balances.length === 0 ? (
                      <div className="rounded-xl bg-[#f4f1ea] px-4 py-4 text-sm leading-7 text-[#5a5e55]">{summary.exists === false ? "Account not found on testnet yet. Fund it with Friendbot." : "No balances found."}</div>
                    ) : summary.balances.map((b, i) => (
                      <div key={`${b.asset}-${i}`} className="flex items-center justify-between rounded-xl bg-[#f4f1ea] px-4 py-3">
                        <div><p className="text-sm font-medium text-[#18251d]">{b.asset}</p><p className="text-[11px] text-[#7a7f74]">{b.issuer ? short(b.issuer, 4) : "Native asset"}</p></div>
                        <p className="font-mono text-sm text-[#18251d]">{Number(b.balance).toLocaleString(undefined, { maximumFractionDigits: 7 })}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[1.5rem] bg-[#18251d] p-5 text-[#f4f1ea]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#b8c7ba]">Powered by</p>
              <div className="mt-4 space-y-3">
                {[["Reflector", "FX oracle"], ["Trustless Work", "Escrow"], ["Passkey Kit", "Smart wallet"], ["Avara UI", "UI components"]].map(([name, role]) => (
                  <div key={name} className="flex items-center justify-between border-b border-white/10 pb-3 last:border-0 last:pb-0">
                    <span className="text-sm font-medium">{name}</span>
                    <span className="text-xs text-[#c8d5c8]">{role}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chat */}
          <div className="min-w-0 rounded-[1.75rem] border border-[#d8d2c6] bg-[#fbf8f2] shadow-[0_8px_30px_rgba(23,26,22,0.04)]">
            <div className="flex items-center justify-between gap-4 border-b border-[#e5dfd3] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#18251d] text-[#f4f1ea]"><Bot className="h-5 w-5" /></div>
                <div>
                  <h1 className="font-['Cabinet_Grotesk',sans-serif] text-xl font-800 tracking-[-0.02em]">BridgeBot Agent</h1>
                  <p className="text-xs text-[#6a6f63]">Quotes with Reflector · Escrows with Trustless Work · You sign</p>
                </div>
              </div>
              <button onClick={() => setMessages([])} className="inline-flex items-center gap-2 rounded-full border border-[#d8d2c6] bg-[#f4f1ea] px-4 py-2.5 text-sm font-medium text-[#5a5e55] hover:bg-[#ece7db]">
                <Plus className="h-4 w-4" /> New chat
              </button>
            </div>

            <div className="h-[calc(100vh-220px)] min-h-[560px] overflow-y-auto px-4 py-6 sm:px-6">
              {messages.length === 0 ? (
                <div className="mx-auto flex h-full max-w-3xl flex-col justify-center">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6a6f63]">Stellar payments assistant</p>
                  <h2 className="mt-4 max-w-3xl font-['Cabinet_Grotesk',sans-serif] text-[clamp(2.2rem,5vw,4.2rem)] font-800 leading-[0.95] tracking-[-0.045em] text-[#171a16]">
                    Ask. Review. <span className="text-[#5b7a63]">Sign.</span>
                  </h2>
                  <p className="mt-5 max-w-2xl text-base leading-8 text-[#5a5e55]">
                    BridgeBot can check balances, quote FX with Reflector, draft a Stellar payment, or prepare a Trustless Work escrow. It never signs for you.
                  </p>
                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    {SUGGESTIONS.map((s) => (
                      <button key={s.label} onClick={() => onSend(s.prompt)} className="group rounded-[1.25rem] border border-[#d8d2c6] bg-[#f7f4ee] p-4 text-left transition hover:-translate-y-0.5 hover:bg-[#f1ece2]">
                        <div className="flex items-start gap-3">
                          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ece7db] text-[#18251d]"><s.icon className="h-4 w-4" /></div>
                          <div>
                            <p className="text-sm font-semibold text-[#18251d]">{s.label}</p>
                            <p className="mt-1 text-xs leading-6 text-[#6a6f63]">{s.desc}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-3xl space-y-6">
                  {messages.map((m) => (
                    <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                      {m.role === "user" ? (
                        <div className="max-w-[85%] rounded-[1.5rem] rounded-br-md bg-[#18251d] px-5 py-3.5 text-sm leading-7 text-[#f4f1ea] whitespace-pre-wrap">
                          {m.parts.map((p, i) => p.type === "text" ? <span key={i}>{p.text}</span> : null)}
                        </div>
                      ) : (
                        <div className="w-full max-w-[92%]">
                          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#6a6f63]">
                            <span className="grid h-6 w-6 place-items-center rounded-full bg-[#ece7db] text-[#18251d]"><Bot className="h-3.5 w-3.5" /></span>
                            BridgeBot
                          </div>
                          <div className="rounded-[1.5rem] rounded-tl-md border border-[#e5dfd3] bg-[#f7f4ee] px-5 py-4 text-sm text-[#2a3028]">
                            {m.parts.map((part, i) => {
                              if (part.type === "text") return <MD key={i} text={part.text} />;
                              if (part.type.startsWith("tool-")) {
                                const p = part as { toolName?: string; state?: string; output?: unknown };
                                const name = (p.toolName || part.type.replace("tool-", "")).replaceAll("_", " ");
                                const done = p.state === "output-available";
                                return (
                                  <div key={i} className="my-3 overflow-hidden rounded-2xl border border-[#d8d2c6] bg-[#fbf8f2]">
                                    <div className="flex items-center gap-2 border-b border-[#e5dfd3] px-4 py-3 text-xs font-medium text-[#18251d]">
                                      {done ? <CheckCircle2 className="h-4 w-4 text-[#5b7a63]" /> : <Loader2 className="h-4 w-4 animate-spin" />}
                                      <span className="capitalize">{name}</span>
                                      <span className="ml-auto rounded-full bg-[#ece7db] px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#6a6f63]">{done ? "done" : "running"}</span>
                                    </div>
                                    {p.output != null ? <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words px-4 py-3 font-mono text-[11px] leading-6 text-[#5a5e55]">{JSON.stringify(p.output, null, 2)}</pre> : null}
                                  </div>
                                );
                              }
                              return null;
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {isBusy && messages[messages.length - 1]?.role === "user" && (
                    <div className="flex items-center gap-2 text-sm text-[#6a6f63]"><Loader2 className="h-4 w-4 animate-spin" /> BridgeBot is working...</div>
                  )}
                  {error && (
                    <div className="rounded-2xl border border-[#f0d8d2] bg-[#fff7f5] px-4 py-3 text-sm text-[#9a4a3a]">
                      <div className="flex items-center gap-2 font-medium"><AlertCircle className="h-4 w-4" /> {error.message}</div>
                    </div>
                  )}
                  <div ref={endRef} />
                </div>
              )}
            </div>

            <div className="border-t border-[#e5dfd3] p-4 sm:p-5">
              <form onSubmit={(e) => { e.preventDefault(); onSend(); }} className="mx-auto max-w-3xl rounded-[1.5rem] border border-[#d8d2c6] bg-[#f7f4ee] p-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend(); } }}
                  placeholder="Ask for a quote, payment draft, or escrow..."
                  rows={2}
                  className="max-h-44 min-h-[60px] w-full resize-none bg-transparent px-3 py-3 text-sm leading-7 text-[#171a16] outline-none placeholder:text-[#8d9187]"
                />
                <div className="flex items-center justify-between gap-3 px-2 pb-1">
                  <div className="flex items-center gap-2 text-[11px] text-[#6a6f63]">
                    <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#ece7db] px-2.5 py-1"><Shield className="h-3 w-3" /> No auto-sign</span>
                    <span className="rounded-full bg-[#ece7db] px-2.5 py-1">Testnet</span>
                  </div>
                  {isBusy ? (
                    <button type="button" onClick={() => stop()} className="rounded-full border border-[#d8d2c6] px-5 py-2.5 text-sm font-medium text-[#5a5e55] hover:bg-[#ece7db]">Stop</button>
                  ) : (
                    <button type="submit" disabled={!input.trim()} className="inline-flex items-center gap-2 rounded-full bg-[#18251d] px-5 py-2.5 text-sm font-medium text-[#f4f1ea] hover:bg-[#2a3a31] disabled:opacity-40">
                      Send <Send className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </form>
              <p className="mx-auto mt-3 max-w-3xl px-2 text-center text-[11px] text-[#7a7f74]">
                Signed in as {user?.primaryEmailAddress?.emailAddress || "user"} · Wallet {walletAddress ? short(walletAddress, 6) : "not connected"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
