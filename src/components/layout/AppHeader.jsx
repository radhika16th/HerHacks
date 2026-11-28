import { Link } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";

export function Wordmark({ className = "" }) {
  return (
    <span className={`font-display font-semibold tracking-tight ${className}`}>
      Cueline<span className="text-[#4f46e5]">.</span>
    </span>
  );
}

export default function AppHeader() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-4 px-5 sm:px-8">
        <Link to="/decks" className="shrink-0">
          <Wordmark className="text-base text-[#0f172a]" />
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            to="/decks"
            className="rounded-md px-2.5 py-1.5 text-[#475569] transition hover:bg-[#f1f5f9] hover:text-[#0f172a]"
            activeProps={{ className: "bg-[#eef2ff] text-[#4f46e5]" }}
          >
            Decks
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden max-w-[200px] truncate text-xs text-muted-foreground sm:block">
            {user?.email}
          </span>
          <Button variant="ghost" size="sm" onClick={logout} className="text-[#475569]">
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>
      </div>
    </header>
  );
}