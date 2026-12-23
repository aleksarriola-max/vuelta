import { useConvexConnectionState } from "convex/react";
import { Component, useEffect, useState, type ReactNode } from "react";
import { UI, type Lang } from "./i18n";

/** Says so when the internet is gone. Answers wait on the phone and go out by themselves when it's back. */
export function Offline({ lang }: { lang: Lang }) {
  const { isWebSocketConnected, hasEverConnected } = useConvexConnectionState();
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (isWebSocketConnected) return setGone(false);
    // A blink isn't worth a word.
    const id = setTimeout(() => setGone(true), hasEverConnected ? 2500 : 7000);
    return () => clearTimeout(id);
  }, [isWebSocketConnected, hasEverConnected]);
  return (
    <div className="offline" role="status">
      {gone && <p>{UI[lang].noInternet}</p>}
    </div>
  );
}

/** If a page breaks, a person still gets words and a way back instead of a blank screen. */
export class Catch extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError = () => ({ broken: true });
  componentDidCatch() {
    document.getElementById("first")?.remove(); // or the message stays hidden behind the written page
  }
  render() {
    if (!this.state.broken) return this.props.children;
    const t = UI[document.documentElement.lang === "es" ? "es" : "en"];
    return (
      <main className="solo notice" role="alert">
        <h1>{t.broken}</h1>
        <p>{t.brokenHelp}</p>
        <p>
          <button className="primary" onClick={() => location.reload()}>
            {t.reload}
          </button>
        </p>
      </main>
    );
  }
}
