import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { Landing } from "@/components/landing";

async function LandingWithAuth() {
  const { userId } = await auth();
  return <Landing userId={userId} />;
}

export default function Home() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f4f1ea]" />}>
      <LandingWithAuth />
    </Suspense>
  );
}
