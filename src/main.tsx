import "@fontsource-variable/inter/opsz.css";
import "./styles/base.css";
import "./styles/home.css";
import "./styles/demo.css";
import "./styles/patient.css";
import "./styles/care.css";
import "./styles/pages.css";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { Catch } from "./Safety";
import { steadyHands } from "./steady";

// After a new version goes live, an open page may ask for a file that is gone. One reload brings the new one.
addEventListener("vite:preloadError", (e) => {
  try {
    if (Date.now() - Number(sessionStorage.getItem("vuelta-reloaded")) < 60_000) return;
    sessionStorage.setItem("vuelta-reloaded", String(Date.now()));
  } catch {
    return; // nowhere to remember it, so the page shows its message instead
  }
  e.preventDefault();
  location.reload();
});

steadyHands(document);

const root = createRoot(document.getElementById("root")!);
const url = import.meta.env.VITE_CONVEX_URL as string | undefined;
root.render(
  url ? (
    <StrictMode>
      <ConvexProvider client={new ConvexReactClient(url)}>
        <Catch>
          <App />
        </Catch>
      </ConvexProvider>
    </StrictMode>
  ) : (
    <p className="notice">VITE_CONVEX_URL is not set. Run “npx convex dev” first.</p>
  ),
);
