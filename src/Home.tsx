import { Homes } from "./Homes";
import type { Lang } from "./i18n";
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
    <main>
      <Stage lang={lang} title={t.title} lead={t.lead} short={t.short} who={t.who} />
      <section className="go">
        <a className="primary big" href="#/judge">
          {t.demo}
        </a>
        <p>{t.hint}</p>
      </section>
      <Homes lang={lang} />
      <Web lang={lang} />
      <p className="home-more">
        <a href="#/how">{t.more}</a>
      </p>
    </main>
  );
}
