import { redirect } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import { authQuery } from "@/lib/AuthContext";
import { currentUrl } from "@/lib/authReturnTo";
import { Button } from "@/components/ui/button";

/** Sends a signed-out visitor to sign in, and back to the page they asked for. */
export async function requireSignedIn({ context, location }) {
  const { user } = await context.queryClient.ensureQueryData(authQuery);
  if (!user) {
    const target =
      typeof window !== "undefined" ? window.location.href : location?.href ?? currentUrl();
    throw redirect({ href: `/login?returnTo=${encodeURIComponent(target)}` });
  }
  return { user };
}

export function AuthGateError() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-5">
      <div className="w-full max-w-sm rounded-lg border border-[#e2e8f0] bg-white p-8 text-center shadow-sm">
        <p className="font-display text-lg font-semibold tracking-tight text-[#0f172a]">
          Cueline<span className="text-[#4f46e5]">.</span>
        </p>
        <h1 className="mt-4 font-display text-xl font-semibold text-[#0f172a]">Sign in to open your studio</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          Your decks live in your account, so you can pick up where you left off.
        </p>
        <Button className="mt-6 w-full" onClick={() => base44.auth.redirectToLogin(currentUrl())}>
          Sign in
        </Button>
      </div>
    </main>
  );
}