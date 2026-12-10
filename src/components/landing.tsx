"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { useEffect, useRef } from "react";
import { ArrowRight, ArrowUpRight, Bot, Globe, Lock, Wallet } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const STACK = ["Stellar", "Soroban", "Reflector Oracle", "Trustless Work", "Passkey Smart Wallets", "Clerk", "Neon + Prisma", "Vercel AI SDK", "Avara UI"];

const ACCORDION = [
  {
    title: "Send across borders",
    body: "Draft a Stellar payment in plain language. BridgeBot builds the unsigned transaction, shows the full summary, and waits for your signature.",
    image: "https://picsum.photos/seed/remittance-finance/1200/1600",
    icon: Bot,
  },
  {
    title: "Price before you pay",
    body: "Reflector oracle feeds on Soroban give the FX context before money moves. No guessing, no hidden rate math.",
    image: "https://picsum.photos/seed/currency-markets/1200/1600",
    icon: Globe,
  },
  {
    title: "Lock funds in escrow",
    body: "Trustless Work milestones hold stablecoin value until the work is real. Release only when the condition is met.",
    image: "https://picsum.photos/seed/contract-handshake/1200/1600",
    icon: Lock,
  },
  {
    title: "Sign with a passkey",
    body: "Passkey smart wallets replace seed phrases with device-native signing. Clerk handles web identity; the wallet handles on-chain authority.",
    image: "https://picsum.photos/seed/secure-device/1200/1600",
    icon: Wallet,
  },
];

const STEPS = [
  { n: "01", title: "Connect", body: "Sign in with Clerk, then connect a Stellar address or passkey smart wallet." },
  { n: "02", title: "Ask", body: "Tell BridgeBot what you need: a quote, a payment, or an escrow." },
  { n: "03", title: "Review", body: "The agent prepares the action with Reflector pricing and a human-readable summary." },
  { n: "04", title: "Sign", body: "You approve with your wallet. Nothing moves without your signature." },
];

export function Landing({ userId }: { userId: string | null }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ctx = gsap.context(() => {
      // Hero entrance (gentle, no scroll dependency)
      if (!reduce.matches) {
        gsap.from("[data-hero]", { y: 40, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.12, delay: 0.1 });
        gsap.from("[data-hero-img]", { scale: 0.92, opacity: 0, duration: 1.2, ease: "power3.out", delay: 0.25 });
      }

      // Image scale & fade scroll (GSAP paradigm 1)
      gsap.utils.toArray<HTMLElement>("[data-reveal-img]").forEach((el) => {
        if (reduce.matches) {
          gsap.set(el, { opacity: 1, scale: 1 });
          return;
        }
        gsap.fromTo(
          el,
          { scale: 0.82, opacity: 0.25 },
          {
            scale: 1,
            opacity: 1,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top 85%", end: "top 25%", scrub: true },
          }
        );
        gsap.fromTo(
          el,
          { opacity: 1 },
          {
            opacity: 0.2,
            ease: "none",
            immediateRender: false,
            scrollTrigger: { trigger: el, start: "bottom 60%", end: "bottom 10%", scrub: true },
          }
        );
      });

      // Card stacking (GSAP paradigm 2)
      const cards = gsap.utils.toArray<HTMLElement>("[data-stack-card]");
      if (!reduce.matches && cards.length) {
        cards.forEach((card, i) => {
          gsap.set(card, { zIndex: i + 1 });
          if (i === 0) return;
          gsap.fromTo(
            card,
            { y: 90, opacity: 0.7 },
            {
              y: 0,
              opacity: 1,
              ease: "none",
              scrollTrigger: {
                trigger: card,
                start: "top 90%",
                end: "top 35%",
                scrub: true,
              },
            }
          );
        });
      }

      // Section reveals
      if (!reduce.matches) {
        gsap.utils.toArray<HTMLElement>("[data-fade]").forEach((el) => {
          gsap.from(el, {
            y: 28, opacity: 0, duration: 0.9, ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 85%" },
          });
        });
      }
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <main ref={root} className="overflow-x-hidden w-full max-w-full bg-[#f4f1ea] text-[#171a16]">
      {/* Navigation */}
      <div className="sticky top-0 z-50 px-4 pt-5 sm:px-6 lg:px-8">
        <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-full border border-[#d8d2c6] bg-[#f8f6f1]/90 px-5 py-3 shadow-[0_8px_30px_rgba(23,26,22,0.04)] backdrop-blur-md">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#18251d] text-[#f4f1ea] text-sm font-semibold tracking-tight">B</span>
            <span className="font-['Cabinet_Grotesk',sans-serif] text-lg font-700 tracking-[-0.02em]">BridgeBot</span>
          </Link>
          <div className="hidden items-center gap-8 text-sm text-[#5a5e55] md:flex">
            <a href="#capabilities" className="transition-colors hover:text-[#171a16]">Capabilities</a>
            <a href="#how" className="transition-colors hover:text-[#171a16]">How it works</a>
            <a href="https://developers.stellar.org" target="_blank" rel="noreferrer" className="transition-colors hover:text-[#171a16]">Stellar docs</a>
          </div>
          <div className="flex items-center gap-3">
            {!userId ? (
              <>
                <Link href="/sign-in" className="hidden rounded-full px-4 py-2 text-sm font-medium text-[#3d4339] transition hover:bg-[#ebe7dd] sm:block">Sign in</Link>
                <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full bg-[#18251d] px-5 py-2.5 text-sm font-medium text-[#f4f1ea] transition hover:bg-[#2a3a31]">
                  Launch app <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full bg-[#18251d] px-5 py-2.5 text-sm font-medium text-[#f4f1ea] transition hover:bg-[#2a3a31]">
                  Open dashboard <ArrowRight className="h-4 w-4" />
                </Link>
                <UserButton />
              </>
            )}
          </div>
        </nav>
      </div>

      {/* ATTENTION: Hero (Artistic Asymmetry) */}
      <section className="px-4 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12 lg:items-end">
          <div className="relative z-10 lg:col-span-7 lg:pb-20">
            <p data-hero className="mb-6 text-sm font-medium tracking-[0.02em] text-[#6a6f63]">
              The Stellar remittance copilot
            </p>
            <h1 data-hero className="max-w-6xl font-['Cabinet_Grotesk',sans-serif] text-[clamp(3rem,5.8vw,5.5rem)] font-800 leading-[0.94] tracking-[-0.045em] text-[#171a16]">
              Move money{" "}
              <span
                className="mx-1 inline-block h-[0.72em] w-[1.8em] translate-y-[0.08em] rounded-full bg-cover bg-center align-baseline"
                style={{ backgroundImage: "url('https://picsum.photos/seed/global-transfer/400/200')" }}
                aria-hidden="true"
              />
              {" "}across borders. Hold every promise in{" "}
              <span className="text-[#5b7a63]">escrow.</span>
            </h1>
            <p data-hero className="mt-8 max-w-xl text-lg leading-8 text-[#5a5e55]">
              BridgeBot turns plain intent into on-chain action on Stellar. Get Reflector FX quotes, prepare payments, and create Trustless Work escrows — then sign with a passkey smart wallet.
            </p>
            <div data-hero className="mt-10 flex flex-wrap items-center gap-4">
              <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full bg-[#18251d] px-7 py-4 text-sm font-semibold text-[#f4f1ea] transition duration-300 hover:bg-[#2a3a31]">
                Start on testnet <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#capabilities" className="inline-flex items-center gap-2 rounded-full border border-[#bfc7b7] bg-transparent px-7 py-4 text-sm font-semibold text-[#18251d] transition duration-300 hover:bg-[#ece8de]">
                Explore capabilities <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <div data-hero className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#6a6f63]">
              <span>Reflector FX oracle</span>
              <span className="text-[#c9c3b8]">/</span>
              <span>Trustless Work escrow</span>
              <span className="text-[#c9c3b8]">/</span>
              <span>Passkey smart wallets</span>
            </div>
          </div>
          <div className="relative lg:col-span-5">
            <div data-hero-img className="group relative overflow-hidden rounded-[2rem] border border-[#d8d2c6] bg-[#d9d3c8]">
              <img
                src="https://picsum.photos/seed/stellar-bridge-city/1200/1500"
                alt="A city skyline representing global money movement"
                className="h-[520px] w-full object-cover grayscale contrast-125 opacity-90 transition-transform duration-700 ease-out group-hover:scale-105 lg:h-[680px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#171a16]/55 via-[#171a16]/5 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 rounded-2xl border border-white/20 bg-[#171a16]/35 p-5 text-[#f4f1ea] backdrop-blur-md">
                <p className="text-xs uppercase tracking-[0.18em] text-[#d6ddd0]">Prepared action</p>
                <p className="mt-2 font-['Cabinet_Grotesk',sans-serif] text-2xl font-700 tracking-[-0.02em]">50 USDC → escrowed</p>
                <p className="mt-1 text-sm text-[#dce3d6]">Quoted by Reflector. Released by Trustless Work. Signed by you.</p>
              </div>
            </div>
            <div className="absolute -left-10 bottom-16 hidden w-56 rounded-2xl border border-[#d8d2c6] bg-[#f8f6f1] p-4 shadow-[0_20px_60px_rgba(23,26,22,0.08)] lg:block">
              <p className="text-xs text-[#6a6f63]">FX quote</p>
              <p className="mt-2 font-['Cabinet_Grotesk',sans-serif] text-3xl font-700 tracking-[-0.03em]">100 USDC</p>
              <p className="mt-1 text-sm text-[#5b7a63]">≈ 5,882 PHP via Reflector</p>
            </div>
          </div>
        </div>
      </section>            <div className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mt-10 max-w-7xl border-t border-[#d8d2c6]" />
      </div>

      {/* Infinite Marquee */}
      <section className="py-8" aria-label="Technology stack">
        <div className="relative overflow-hidden">
          <div className="flex w-max gap-10 whitespace-nowrap animate-[marquee_28s_linear_infinite] motion-reduce:animate-none">
            {[...STACK, ...STACK].map((item, i) => (
              <span key={`${item}-${i}`} className="flex items-center gap-10 font-['Cabinet_Grotesk',sans-serif] text-2xl font-500 tracking-[-0.02em] text-[#8a8e83] md:text-3xl">
                {item}
                <span className="h-1.5 w-1.5 rounded-full bg-[#b8bfb0]" aria-hidden="true" />
              </span>
            ))}
          </div>
        </div>
        <style>{`@keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } } @media (prefers-reduced-motion: reduce) { .animate-\\[marquee_28s_linear_infinite\\] { animation: none !important; } }`}</style>
      </section>

      {/* INTEREST: Horizontal Accordions */}
      <section id="capabilities" className="px-4 py-32 sm:px-6 md:py-48 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div data-fade className="mb-14 max-w-3xl">
            <p className="text-sm font-medium text-[#6a6f63]">What BridgeBot handles</p>
            <h2 className="mt-4 font-['Cabinet_Grotesk',sans-serif] text-[clamp(2.2rem,4.5vw,4.2rem)] font-800 leading-[0.96] tracking-[-0.04em]">
              Four moves. One{" "}
              <span
                className="mx-1 inline-block h-[0.72em] w-[1.7em] translate-y-[0.08em] rounded-full bg-cover bg-center align-baseline"
                style={{ backgroundImage: "url('https://picsum.photos/seed/stellar-network/400/200')" }}
                aria-hidden="true"
              />
              {" "}clear flow.
            </h2>
          </div>

          <div className="flex min-h-[560px] flex-col gap-3 lg:h-[620px] lg:flex-row">
            {ACCORDION.map((item, i) => (
              <div
                key={item.title}
                className="group relative min-h-[220px] overflow-hidden rounded-[1.75rem] border border-[#d8d2c6] bg-[#1a211c] transition-all duration-700 ease-out lg:min-h-0 lg:flex-[1] lg:hover:flex-[3.2]"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-55 grayscale contrast-125 transition-transform duration-700 ease-out group-hover:scale-105 group-hover:opacity-70"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141916]/90 via-[#141916]/35 to-[#141916]/10" />
                <div className="relative flex h-full flex-col justify-end p-7 sm:p-8">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#f4f1ea] backdrop-blur">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <p className="font-['Cabinet_Grotesk',sans-serif] text-3xl font-700 tracking-[-0.03em] text-[#f4f1ea] sm:text-4xl">
                    {item.title}
                  </p>
                  <p className="mt-3 max-w-md text-sm leading-7 text-[#d8ddd2] opacity-90 lg:max-w-sm lg:opacity-0 lg:transition-opacity lg:duration-500 lg:group-hover:opacity-100">
                    {item.body}
                  </p>
                  <p className="mt-5 text-xs uppercase tracking-[0.18em] text-[#c5ccbf]">0{i + 1}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DESIRE: Image Scale & Fade Scroll + proof */}
      <section className="px-4 py-32 sm:px-6 md:py-48 lg:px-8 bg-[#ece7db]">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12 lg:items-start">
          <div data-fade className="lg:col-span-4 lg:sticky lg:top-10">
            <p className="text-sm font-medium text-[#6a6f63]">Built for real trust</p>
            <h2 className="mt-4 font-['Cabinet_Grotesk',sans-serif] text-[clamp(2.2rem,4.2vw,4rem)] font-800 leading-[0.96] tracking-[-0.04em]">
              Every action is prepared, priced, and signed on purpose.
            </h2>
            <p className="mt-6 max-w-md text-base leading-8 text-[#5a5e55]">
              The agent never moves funds on its own. It reads Reflector, drafts the Stellar transaction, and hands control back to the human with a passkey.
            </p>
            <div className="mt-10 space-y-5 border-t border-[#cdc7ba] pt-6">
              {[
                ["Reflector", "On-chain FX and price context before you send."],
                ["Trustless Work", "Milestone escrow for payouts that need conditions."],
                ["Passkey Kit", "Smart-wallet signing without seed phrases."],
              ].map(([name, desc]) => (
                <div key={name} className="grid grid-cols-[120px_1fr] gap-4 text-sm">
                  <p className="font-semibold text-[#18251d]">{name}</p>
                  <p className="leading-7 text-[#5a5e55]">{desc}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-8">
            <div className="grid gap-6">
              <div className="overflow-hidden rounded-[2rem] border border-[#d2cbbb]">
                <img data-reveal-img src="https://picsum.photos/seed/payment-desk/1600/1000" alt="A workspace representing payment operations" className="h-[420px] w-full object-cover grayscale contrast-125 opacity-90 md:h-[560px]" />
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="overflow-hidden rounded-[2rem] border border-[#d2cbbb]">
                  <img data-reveal-img src="https://picsum.photos/seed/escrow-agreement/1000/1200" alt="People reviewing an agreement" className="h-[360px] w-full object-cover grayscale contrast-125 opacity-90 md:h-[460px]" />
                </div>
                <div className="overflow-hidden rounded-[2rem] border border-[#d2cbbb]">
                  <img data-reveal-img src="https://picsum.photos/seed/mobile-security/1000/1200" alt="A phone representing passkey security" className="h-[360px] w-full object-cover grayscale contrast-125 opacity-90 md:h-[460px]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DESIRE: Card Stacking / How it works */}
      <section id="how" className="px-4 py-32 sm:px-6 md:py-48 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div data-fade className="mb-16 max-w-3xl">
            <p className="text-sm font-medium text-[#6a6f63]">How it works</p>
            <h2 className="mt-4 font-['Cabinet_Grotesk',sans-serif] text-[clamp(2.2rem,4.5vw,4.2rem)] font-800 leading-[0.96] tracking-[-0.04em]">
              From intent to signed transaction.
            </h2>
          </div>
          <div className="mx-auto max-w-5xl space-y-5">
            {STEPS.map((step, i) => (
              <div
                key={step.n}
                data-stack-card
                className="grid gap-6 rounded-[2rem] border border-[#d8d2c6] p-7 shadow-[0_10px_40px_rgba(23,26,22,0.04)] md:grid-cols-[120px_1fr_1fr] md:items-start md:p-10"
                style={{ backgroundColor: i % 2 === 0 ? "#f8f6f1" : "#18251d", color: i % 2 === 0 ? "#171a16" : "#f4f1ea" }}
              >
                <p className={`font-['Cabinet_Grotesk',sans-serif] text-5xl font-800 tracking-[-0.04em] ${i % 2 === 0 ? "text-[#b8c3b2]" : "text-[#8ea091]"}`}>{step.n}</p>
                <h3 className="font-['Cabinet_Grotesk',sans-serif] text-3xl font-700 tracking-[-0.03em] md:text-4xl">{step.title}</h3>
                <p className={`text-base leading-8 ${i % 2 === 0 ? "text-[#5a5e55]" : "text-[#d6ddd0]"}`}>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACTION: CTA + Footer */}
      <section className="px-4 pb-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-[#18251d] px-6 py-16 text-[#f4f1ea] sm:px-10 md:py-24">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div>
              <p className="text-sm font-medium text-[#b8c7ba]">Ready for testnet</p>
              <h2 className="mt-5 max-w-5xl font-['Cabinet_Grotesk',sans-serif] text-[clamp(2.6rem,5.5vw,5.2rem)] font-800 leading-[0.92] tracking-[-0.045em]">
                Build the bridge your money deserves.
              </h2>
              <p className="mt-6 max-w-xl text-lg leading-8 text-[#cfd8ca]">
                Open the dashboard, connect a wallet, and let BridgeBot prepare the next move — with quotes, escrow, and human-controlled signing.
              </p>
            </div>
            <div className="flex flex-col items-start gap-4 lg:items-end">
              <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full bg-[#f4f1ea] px-8 py-4 text-sm font-semibold text-[#18251d] transition duration-300 hover:bg-[#e6e1d6]">
                Open BridgeBot <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="text-sm text-[#b8c7ba]">No auto-signing. No seed phrase required for smart wallets.</p>
            </div>
          </div>
          <div className="mt-16 grid gap-8 border-t border-white/15 pt-8 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="font-['Cabinet_Grotesk',sans-serif] text-2xl font-700 tracking-[-0.02em]">BridgeBot</p>
              <p className="mt-2 max-w-md text-sm leading-7 text-[#cfd8ca]">A Stellar remittance and escrow copilot built with Reflector, Trustless Work, Passkey Kit, Clerk, Neon, Prisma, and Avara UI.</p>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#dbe3d6]">
              <a href="https://developers.stellar.org" target="_blank" rel="noreferrer" className="hover:text-white">Stellar</a>
              <a href="https://reflector.network" target="_blank" rel="noreferrer" className="hover:text-white">Reflector</a>
              <a href="https://docs.trustlesswork.com" target="_blank" rel="noreferrer" className="hover:text-white">Trustless Work</a>
              <a href="https://avaraui.com" target="_blank" rel="noreferrer" className="hover:text-white">Avara UI</a>
              <a href="https://github.com/stellar/passkey-kit" target="_blank" rel="noreferrer" className="hover:text-white">Passkey Kit</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
