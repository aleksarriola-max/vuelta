import { renderToStaticMarkup } from "react-dom/server";
import { Home } from "../Home";
import type { Lang } from "../i18n";
import { TopBar } from "../TopBar";

/**
 * The home page written ahead, at build time. A phone shows it before any code
 * arrives, and so does anything that reads the page without running it. The
 * app takes its place as soon as it is ready (Stage.tsx).
 */
export const first = (lang: Lang) =>
  renderToStaticMarkup(
    <div lang={lang}>
      <TopBar lang={lang} page="" setLang={() => {}} />
      <Home lang={lang} />
    </div>,
  );
