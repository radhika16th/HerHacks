import { Link } from "react-router-dom";
export default function AppHeader() {
  return (
    <header className="border-b bg-white">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
        <Link to="/" className="font-display text-lg font-semibold">
          Cueline<span className="text-primary">.</span>
        </Link>
        <Link to="/decks" className="text-sm">
          Your decks
        </Link>
      </nav>
    </header>
  );
}
