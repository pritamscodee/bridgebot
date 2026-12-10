# BridgeBot


<img width="1772" height="910" alt="bridgebot1" src="https://github.com/user-attachments/assets/efef873a-d35d-420a-b2d5-e49f97c6c0bb" />
<img width="1582" height="876" alt="bridgebot2" src="https://github.com/user-attachments/assets/9e993680-cfa4-477b-89c0-5b1be21179e5" />



BridgeBot is a Stellar testnet app for cross-border payments and milestone escrows. It has a small dashboard where you can connect a Stellar address, ask an agent to quote FX or prepare a payment/escrow action, then review and sign the transaction yourself.

## What it uses


https://github.com/user-attachments/assets/d2ea9b7b-11b5-4619-8b21-83c481342573




Stellar / Soroban** — wallet balances and unsigned payment transactions (`@stellar/stellar-sdk`)
- **Reflector** — on-chain FX/price quotes (`src/lib/reflector.ts`)
- **Trustless Work** — escrow create/release flow (`src/lib/trustless.ts`)
- **Passkey Kit** — smart-wallet signing scaffold (`src/lib/passkey-wallet.ts`, `passkey-kit`)
- **Clerk** — web auth
- **Neon + Prisma** — Postgres data model
- **Vercel AI SDK** — chat endpoint and tool calling (`/api/agent`)
- **Avara UI** — UI components installed via shadcn registry

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
CLERK_SECRET_KEY=...
DATABASE_URL=...
OPENAI_API_KEY=...
# optional but needed for full flows
NEXT_PUBLIC_TRUSTLESSWORK_API_KEY=...
NEXT_PUBLIC_REFLECTOR_CONTRACT_ID=...
NEXT_PUBLIC_WALLET_WASM_HASH=...
```

Then:

```bash
npx prisma generate
npx prisma db push
npm run dev
```

Open `http://localhost:3000`.

## Project layout

```text
src/app/page.tsx            Landing page
src/app/dashboard/page.tsx  Dashboard + chat UI
src/app/api/agent/route.ts  Agent endpoint (tool calling)
src/app/api/wallet/route.ts Wallet balance lookup
src/app/api/quote/route.ts  Reflector quote endpoint
src/lib/stellar.ts          Stellar helpers / payment XDR builder
src/lib/reflector.ts        Reflector oracle reads
src/lib/trustless.ts        Trustless Work API calls
src/lib/agent-tools.ts      Agent tools
src/lib/passkey-wallet.ts   Passkey smart-wallet wiring
prisma/schema.prisma        Database schema
```

## Deck

- [BridgeBot pitch deck (Gamma)](https://gamma.app/docs/BridgeBot-CrossBorder-Payments-on-Stellar-p6prhzc4tdiqv71)

#CI/CD

<img width="1913" height="892" alt="image" src="https://github.com/user-attachments/assets/a8e58cc3-e44e-437a-a21a-06bcdd44c530" />

## Notes
demo on youtube : https://youtu.be/GY8CS-1Aqc4
- The agent prepares unsigned transactions. It does not sign or submit payments for you.
- The app is configured for Stellar testnet by default.
- Escrow and oracle calls depend on the corresponding env/config values being set.


