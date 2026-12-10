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
  Send, Shield, Sparkles, Wallet, AlertCircle, Plus, CircleDollarSign, Landmark,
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
  { icon: CircleDollarSign, label: "Quote 100 USDC to PHP", prompt: "Quote 100 USDC to PHP using Reflector and explain the rate source." },
  { icon: Wallet, label: "Check my wallet balance", prompt: "What is my wallet balance?" },
  { icon: Send, label: "Draft a payment", prompt: "Build an unsigned payment of 10 USDC to GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF with memo demo." },
  { icon: Landmark, label: "Create an escrow", prompt: "Create a single-release escrow of 50 USDC for a freelancer milestone to GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF." },
];

function Markdown({ text }: { text: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => <p className="mb-3 last:mb-0 leading-7">{children}</p>,
        ul: ({ children }) => <ul className="mb-3 ml-5 list-disc space-y-1 last:mb-0">{children}</ul>,
        ol: ({ children }) => <ol className="mb-3 ml-5 list-decimal space-y-1 last:mb-0">{children}</ol>,
        li: ({ children }) => <li className="leading-7">{children}</li>,
        strong: ({ children }) => <strong className="font-semibold text-[#18251d]">{children}</strong>,
        code: ({ children, className }) => {
          const block = className?.includes("language-");
          return block ? (
            <code className="block overflow-x-auto rounded-xl bg-[#171a16] p-3 text-[12px] leading-6 text-[#f4f1ea]">{children}</code>
          ) : (
            <code className="rounded bg-[#ece7db] px-1.5 py-0.5 text-[12px] text-[#18251d]">{children}</code>
          );
        },
        pre: ({ children }) => <pre className="mb-3 overflow-x-auto last:mb-0">{children}</pre>,
        a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer" className="underline decoration-[#aeb8a6] underline-offset-2 hover:text-[#18251d]">{children}</a>,
        h1: ({ children }) => <h1 className="mb-2 mt-4 font-['Cabinet_Grotesk',sans-serif] text-xl font-700">{children}</h1>,
        h2: ({ children }) => <h2 className="mb-2 mt-4 font-['Cabinet_Grotesk',sans-serif] text-lg font-700">{children}</h2>,
        h3: ({ children }) => <h3 className="mb-2 mt-3 font-['Cabinet_Grotesk',sans-serif] text-base font-700">{children}</h3>,
        table: ({ children }) => <div className="mb-3 overflow-x-auto"><table className="min-w-full text-left text-sm">{children}</table></div>,
        th: ({ children }) => <th className="border-b border-[#d8d2c6] px-2 py-1.5 font-semibold">{children}</th>,
        td: ({ children }) => <td className="border-b border-[#ece7db] px-2 py-1.5">{children}</td>,
        blockquote: ({ children }) => <blockquote className="mb-3 border-l-2 border-[#bfc8b4] pl-4 text-[#5a5e55]">{children}</blockquote>,
      }}
    >
      {text}
    </ReactMarkdown>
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/agent", body: { walletAddress: walletAddress || null } }),
    [walletAddress]
  );
  const { messages, sendMessage, status, error, stop, setMessages } = useChat({ transport });
  const isBusy = status === "submitted" || status === "streaming";

  useEffect(() => { const saved = localStorage.getItem("bridgebot_wallet"); if (saved) { setWalletAddress(saved); setWalletInput(saved); } }, []);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, status]);
  async function loadWallet(address: string) {
    if (!address) return; setLoadingWallet(true); setWalletError(null);
    try {
      const res = await fetch(`/api/wallet?address=${encodeURIComponent(address)}`); const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load wallet"); setSummary(data);
    } catch (e: any) { setWalletError(e.message); setSummary(null); } finally { setLoadingWallet(false); }
  }
  useEffect(() => { if (walletAddress) loadWallet(walletAddress); }, [walletAddress]);
  function connectWallet() { const addr = walletInput.trim(); if (!addr) return; setWalletAddress(addr); localStorage.setItem("bridgebot_wallet", addr); setNotice("Wallet connected. Agent will use it as the default sender."); setTimeout(() => setNotice(null), 2500); }
  function disconnectWallet() { setWalletAddress(""); setWalletInput(""); setSummary(null); localStorage.removeItem("bridgebot_wallet"); }
  async function onSend(text?: string) { const value = (text ?? input).trim(); if (!value || isBusy) return; setInput(""); await sendMessage({ text: value }); }
  async function copy(text: string) { await navigator.clipboard.writeText(text); setNotice("Copied."); setTimeout(() => setNotice(null), 1200); }

  return (
    <main className="min-h-screen bg-[#f4f1ea] text-[#171a16]">
      <div className="mx-auto flex min-h-screen max-w-[1680px] flex-col px-4 py-4 sm:px-6">
        <header className="flex items-center justify-between rounded-[1.25rem] border border-[#d8d2c6] bg-[#f8f6f1]/90 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ece7db] text-[#18251d] hover:bg-[#e2dbc9]"><ArrowLeft className="h-4 w-4" /></Link>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#18251d] text-[#f4f1ea]"><Orbit className="h-4 w-4" /></div>
            <div>
              <p className="font-['Cabinet_Grotesk',sans-serif] text-base font-800 tracking-[-0.02em]">BridgeBot</p>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6a6f63]">Stellar agent workspace</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden rounded-full border border-[#d8d2c6] bg-[#f4f1ea] px-3 py-1.5 text-xs text-[#5a5e55] sm:block">
              {walletAddress ? `Wallet ${short(walletAddress, 6)}` : "No wallet connected"}
            </div>
            <UserButton />
          </div>
        </header>

        {notice && <div className="mt-3 rounded-xl border border-[#d7dfc9] bg-[#eef3e8] px-4 py-3 text-sm text-[#3d5a47]">{notice}</div>}

        <div className="mt-4 grid min-h-0 flex-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          {/* Sidebar */}
          <aside className="flex flex-col gap-4">
            <section className="rounded-[1.5rem] border border-[#d8d2c6] bg-[#f8f6f1] p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6a6f63]">Wallet</p>
                  <h2 className="mt-1 font-['Cabinet_Grotesk',sans-serif] text-xl font-700 tracking-[-0.02em]">Stellar account</h2>
                </div>
                <Wallet className="h-5 w-5 text-[#18251d]" />
              </div>
              <p className="mt-2 text-sm leading-6 text-[#5a5e55]">Connect a G.../C... address. Payments and escrows are prepared unsigned.</p>
              <div className="mt-4 flex gap-2">
                <input value={walletInput} onChange={(e) => setWalletInput(e.target.value)} placeholder="G... or C... address" className="min-w-0 flex-1 rounded-xl border border-[#d8d2c6] bg-[#f4f1ea] px-3 py-2.5 text-sm outline-none focus:border-[#8ea091]" />
                <button onClick={connectWallet} className="rounded-xl bg-[#18251d] px-4 py-2.5 text-sm font-medium text-[#f4f1ea] hover:bg-[#2a3a31]">Connect</button>
              </div>
              {walletAddress && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#ece7db] px-3 py-2 text-xs text-[#5a5e55]">
                  <span className="truncate font-mono">{short(walletAddress, 8)}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => copy(walletAddress)} className="hover:text-[#18251d]"><Copy className="h-3.5 w-3.5" /></button>
                    <a href={explorerAccountUrl(walletAddress)} target="_blank" rel="noreferrer" className="hover:text-[#18251d]"><ArrowUpRight className="h-3.5 w-3.5" /></a>
                    <button onClick={disconnectWallet} className="text-[#8a5a4a] hover:underline">Disconnect</button>
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-[1.5rem] border border-[#d8d2c6] bg-[#f8f6f1] p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6a6f63]">Balances</p>
                  <h2 className="mt-1 font-['Cabinet_Grotesk',sans-serif] text-xl font-700 tracking-[-0.02em]">Snapshot</h2>
                </div>
                <button onClick={() => walletAddress && loadWallet(walletAddress)} className="rounded-lg p-2 text-[#6a6f63] hover:bg-[#ece7db]"><RefreshCw className={`h-4 w-4 ${loadingWallet ? "animate-spin" : ""}`} /></button>
              </div>
              {!walletAddress && <p className="mt-4 text-sm text-[#5a5e55]">Connect a wallet to load balances.</p>}
              {loadingWallet && <p className="mt-4 flex items-center gap-2 text-sm text-[#5a5e55]"><Loader2 className="h-4 w-4 animate-spin" />Loading...</p>}
              {walletError && <p className="mt-4 rounded-xl bg-[#fff5f3] p-3 text-sm text-[#9a4a3a]">{walletError}</p>}
              {summary && !loadingWallet && (
                <div className="mt-4 space-y-2">
                  {summary.balances.length === 0 && <p className="rounded-xl bg-[#ece7db] p-3 text-sm text-[#5a5e55]">{summary.exists === false ? "Account not found on testnet. Fund with Friendbot first." : "No balances found."}</p>}
                  {summary.balances.map((b, i) => (
                    <div key={`${b.asset}-${i}`} className="flex items-center justify-between rounded-xl bg-[#ece7db] px-3 py-3">
                      <div><p className="text-sm font-medium">{b.asset}</p><p className="text-[11px] text-[#6a6f63]">{b.issuer ? short(b.issuer, 4) : "Native"}</p></div>
                      <p className="font-mono text-sm text-[#18251d]">{Number(b.balance).toLocaleString(undefined, { maximumFractionDigits: 7 })}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-[1.5rem] border border-[#d8d2c6] bg-[#18251d] p-5 text-[#f4f1ea]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#b8c7ba]">Ecosystem</p>
              <div className="mt-4 space-y-3 text-sm">
                {[["Reflector", "FX oracle quotes"], ["Trustless Work", "Milestone escrow"], ["Passkey Kit", "Smart wallet signing"], ["Avara UI", "Component system"]].map(([name, role]) => (
                  <div key={name} className="flex items-start justify-between gap-3 border-b border-white/10 pb-3 last:border-0 last:pb-0">
                    <span className="font-medium">{name}</span>
                    <span className="text-right text-[#cfd8ca]">{role}</span>
                  </div>
                ))}
              </div>
            </section>
          </aside>

          {/* Chat workspace */}
          <section className="flex min-h-[72vh] min-w-0 flex-col rounded-[1.75rem] border border-[#d8d2c6] bg-[#fbf9f4] shadow-[0_10px_40px_rgba(23,26,22,0.04)]">
            <div className="flex items-center justify-between border-b border-[#e3ddd2] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#18251d] text-[#f4f1ea]"><Bot className="h-5 w-5" /></div>
                <div>
                  <h2 className="font-['Cabinet_Grotesk',sans-serif] text-lg font-700 tracking-[-0.02em]">BridgeBot Agent</h2>
                  <p className="text-xs text-[#6a6f63]">Vercel AI SDK + Stellar tools · confirms before signing</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setMessages([])} className="inline-flex items-center gap-2 rounded-full border border-[#d8d2c6] bg-[#f4f1ea] px-3 py-2 text-xs font-medium text-[#5a5e55] hover:bg-[#ece7db]">
                  <Plus className="h-3.5 w-3.5" /> New chat
                </button>
                <div className="hidden items-center gap-2 rounded-full bg-[#ece7db] px-3 py-2 text-xs text-[#5a5e55] sm:flex"><Shield className="h-3.5 w-3.5" /> No auto-sign</div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6">
              {messages.length === 0 ? (
                <div className="mx-auto flex h-full max-w-3xl flex-col justify-center py-8">
                  <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-[#ece7db] px-3 py-1 text-xs font-medium text-[#3d5a47]"><Sparkles className="h-3.5 w-3.5" /> Agent ready</div>
                  <h3 className="font-['Cabinet_Grotesk',sans-serif] text-[clamp(2rem,4vw,3.5rem)] font-800 leading-[0.98] tracking-[-0.04em] text-[#171a16]">
                    What do you want to bridge?
                  </h3>
                  <p className="mt-4 max-w-2xl text-base leading-8 text-[#5a5e55]">
                    Quote FX with Reflector, prepare a Stellar payment, or create a Trustless Work escrow. I’ll show the action clearly and you sign it.
                  </p>
                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    {SUGGESTIONS.map((s) => (
                      <button key={s.label} onClick={() => onSend(s.prompt)} className="group flex items-start gap-3 rounded-[1.25rem] border border-[#d8d2c6] bg-[#f8f6f1] p-4 text-left transition hover:bg-[#f1ece2]">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ece7db] text-[#18251d] group-hover:bg-[#e2dbc9]"><s.icon className="h-4 w-4" /></span>
                        <span>
                          <span className="block text-sm font-medium text-[#18251d]">{s.label}</span>
                          <span className="mt-1 block text-xs leading-6 text-[#6a6f63]">Send this prompt</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-3xl space-y-6">
                  {messages.map((m) => (
                    <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div className={`${m.role === "user" ? "max-w-[82%] rounded-[1.5rem] rounded-br-md bg-[#18251d] px-5 py-3.5 text-[#f4f1ea]" : "max-w-[92%] w-full"}`}>
                        {m.role === "assistant" && (
                          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#6a6f63]">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ece7db] text-[#18251d]"><Bot className="h-3.5 w-3.5" /></span>
                            BridgeBot
                          </div>
                        )}
                        <div className={`${m.role === "user" ? "text-sm leading-7 whitespace-pre-wrap" : "rounded-[1.5rem] rounded-tl-md border border-[#e3ddd2] bg-[#f8f6f1] px-5 py-4 text-sm text-[#2a3028]"}`}>
                          {m.parts.map((part, i) => {
                            if (part.type === "text") return m.role === "user" ? <span key={i}>{part.text}</span> : <Markdown key={i} text={part.text} />;
                            if (part.type.startsWith("tool-")) {
                              const p: any = part;
                              const name = p.toolName || part.type.replace("tool-", "");
                              const done = p.state === "output-available";
                              return (
                                <div key={i} className="my-3 overflow-hidden rounded-2xl border border-[#d8d2c6] bg-[#f4f1ea]">
                                  <div className="flex items-center gap-2 border-b border-[#e3ddd2] px-4 py-2.5 text-xs font-medium text-[#18251d]">
                                    {done ? <CheckCircle2 className="h-3.5 w-3.5 text-[#5b7a63]" /> : <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6a6f63]" />}
                                    {name.replaceAll("_", " ")}
                                    <span className="ml-auto text-[10px] uppercase tracking-[0.14em] text-[#8a8f84]">{done ? "result" : "running"}</span>
                                  </div>
                                  {p.output && <pre className="max-h-72 overflow-auto px-4 py-3 text-[11px] leading-6 text-[#5a5e55] whitespace-pre-wrap break-words">{JSON.stringify(p.output, null, 2)}</pre>}
                                </div>
                              );
                            }
                            return null;
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                  {isBusy && messages[messages.length - 1]?.role === "user" && (
                    <div className="flex justify-start">
                      <div className="rounded-[1.5rem] border border-[#e3ddd2] bg-[#f8f6f1] px-5 py-4 text-sm text-[#5a5e55]"><span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> BridgeBot is working...</span></div>
                    </div>
                  )}
                  {error && (
                    <div className="rounded-2xl border border-[#f0d8d2] bg-[#fff7f5] px-4 py-3 text-sm text-[#9a4a3a]">
                      <div className="flex items-center gap-2 font-medium"><AlertCircle className="h-4 w-4" /> Agent error</div>
                      <p className="mt-1">{error.message}</p>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            <div className="border-t border-[#e3ddd2] px-4 py-4 sm:px-5">
              <form onSubmit={(e) => { e.preventDefault(); onSend(); }} className="mx-auto max-w-3xl rounded-[1.5rem] border border-[#d8d2c6] bg-[#f8f6f1] p-2 shadow-sm">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend(); } }}
                  placeholder="Ask BridgeBot to quote FX, send a payment, or create an escrow..."
                  rows={2}
                  className="max-h-44 min-h-[56px] w-full resize-none bg-transparent px-3 py-3 text-sm leading-7 text-[#171a16] outline-none placeholder:text-[#8a8f84]"
                />
                <div className="flex items-center justify-between gap-3 px-2 pb-1">
                  <div className="flex items-center gap-2 text-[11px] text-[#7a7f74]">
                    <span className="rounded-full bg-[#ece7db] px-2.5 py-1">Reflector</span>
                    <span className="rounded-full bg-[#ece7db] px-2.5 py-1">Trustless Work</span>
                    <span className="hidden rounded-full bg-[#ece7db] px-2.5 py-1 sm:inline">Passkey wallet</span>
                  </div>
                  {isBusy ? (
                    <button type="button" onClick={() => stop()} className="rounded-full border border-[#d8d2c6] px-4 py-2.5 text-sm font-medium text-[#5a5e55] hover:bg-[#ece7db]">Stop</button>
                  ) : (
                    <button type="submit" disabled={!input.trim()} className="inline-flex items-center gap-2 rounded-full bg-[#18251d] px-5 py-2.5 text-sm font-medium text-[#f4f1ea] hover:bg-[#2a3a31] disabled:opacity-40">
                      <Send className="h-4 w-4" /> Send
                    </button>
                  )}
                </div>
              </form>
              <p className="mx-auto mt-2 max-w-3xl px-2 text-[11px] text-[#7a7f74]">
                Signed in as {user?.primaryEmailAddress?.emailAddress || "user"} · wallet {walletAddress ? short(walletAddress, 6) : "not connected"} · AI can make mistakes; verify before signing.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
