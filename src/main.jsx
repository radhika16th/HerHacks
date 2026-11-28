import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  Link,
  RouterProvider,
  useRouteError,
} from "react-router-dom";
import { listDecks, loadDeck } from "./lib/decks";
import Decks from "./pages/Decks";
import Outline from "./pages/Outline";
import Present from "./pages/Present";
import "./index.css";

function RouteError() {
  const error = useRouteError();
  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-xl font-semibold">Could not open the studio</h1>
      <p role="alert">{error?.message || "This page is unavailable."}</p>
      <Link to="/decks" className="text-primary">
        Your decks
      </Link>
    </main>
  );
}
const routes = [
  { path: "/", element: <Decks />, loader: listDecks },
  { path: "/decks", element: <Decks />, loader: listDecks },
  { path: "/decks/:deckId", element: <Outline />, loader: loadDeck },
  { path: "/decks/:deckId/present", element: <Present />, loader: loadDeck },
];
const router = createBrowserRouter(
  routes.map((route) => ({ ...route, errorElement: <RouteError /> })),
);
createRoot(document.getElementById("root")).render(
  <RouterProvider router={router} />,
);
