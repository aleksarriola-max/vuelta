import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/atkinson-hyperlegible-next/400.css";
import "@fontsource/atkinson-hyperlegible-next/600.css";
import "@fontsource/atkinson-hyperlegible-next/800.css";
import "./styles.css";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { Catch } from "./Safety";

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
