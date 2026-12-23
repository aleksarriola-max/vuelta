/** Stand-in for "convex/react" that talks to preview/server.mjs. Never part of a build. */
import { getFunctionName } from "convex/server";
import { createElement, Fragment, useCallback, useEffect, useState, type ReactNode } from "react";

async function call(kind: string, ref: any, args: unknown) {
  const res = await fetch("/__preview", {
    method: "POST",
    body: JSON.stringify({ kind, name: getFunctionName(ref), args }),
  });
  const out = await res.json();
  if (out.error) throw Object.assign(new Error(out.error.message), { data: out.error.data });
  return out.value;
}
export function useQuery(ref: any, args: unknown) {
  const [state, set] = useState<{ value?: unknown; key?: string }>({});
  const key = getFunctionName(ref) + JSON.stringify(args);
  useEffect(() => {
    if (args === "skip") return;
    let live = true;
    let last = "";
    const tick = async () => {
      try {
        const value = await call("query", ref, args);
        const text = JSON.stringify(value);
        if (live && text !== last) {
          last = text;
          set({ value, key });
        }
      } catch (e) {
        console.error(e);
      }
      if (live) setTimeout(tick, 200);
    };
    void tick();
    return () => {
      live = false;
    };
  }, [key]);
  return state.key === key ? state.value : undefined;
}
export const useMutation = (ref: any) =>
  useCallback((args: unknown) => call("mutation", ref, args), [getFunctionName(ref)]);
export const useAction = (ref: any) =>
  useCallback((args: unknown) => call("action", ref, args), [getFunctionName(ref)]);
export class ConvexReactClient {
  constructor(_url: string) {}
}
export const ConvexProvider = ({ children }: { children?: ReactNode }) =>
  createElement(Fragment, null, children);

/** `window.__offline = true` plays a lost connection. */
export function useConvexConnectionState() {
  const [on, set] = useState(true);
  useEffect(() => {
    const id = setInterval(() => set(!(window as { __offline?: boolean }).__offline), 200);
    return () => clearInterval(id);
  }, []);
  return { isWebSocketConnected: on, hasEverConnected: true };
}
