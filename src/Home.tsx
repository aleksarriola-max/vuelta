import { Homes } from "./Homes";
import type { Lang } from "./i18n";
import { Showcase } from "./Showcase";
import { SITE } from "./siteText";
import { Stage } from "./Stage";
import { Web } from "./Web";

/**
 * Three things and one button: what happens tonight, why it matters, and who
 * it joins. Everything else is one page away (How.tsx).
 */
export function Home({ lang }: { lang: Lang }) {
  const t = SITE[lang].home;
  return (
    <main className="home">
      <Stage lang={lang} title={t.title} lead={t.lead} short={t.short} who={t.who}>
        <div className="go">
          <a className="primary big" href="#/judge">
            {t.demo}
          </a>
          <p>{t.hint}</p>
        </div>
      </Stage>
      <Showcase lang={lang} />
      <Homes lang={lang} />
      <Web lang={lang} />
      <p className="home-more">
        <a className="ghost big" href="#/how">
          {t.more}
        </a>
      </p>
    </main>
  );
}
