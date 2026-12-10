import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f1ea] px-4">
      <Suspense fallback={<div className="text-sm text-[#6a6f63]">Loading sign in...</div>}>
        <SignIn />
      </Suspense>
    </div>
  );
}
