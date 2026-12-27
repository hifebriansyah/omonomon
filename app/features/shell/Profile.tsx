// A ghost's profile page (/:slug/profile/, was assets/scripts/shell/profile.js): who she is, her stories and her
// three latest whispers.
import { type CSSProperties, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { AppBar } from "~/components/AppBar";
import { useHydrated } from "~/components/ClientOnly";
import { Page } from "~/components/Page";
import { loadMode } from "~/features/chat/history-store";
import { useWhispersApi } from "~/features/whispers/api";
import type { Whisper, WhisperPage } from "~/features/whispers/types";
import { asset } from "~/lib/asset";
import { type Character, stories } from "~/lib/content";
import { characterSeo } from "~/lib/head";
import { localize, useLang } from "~/lib/lang";
import { chatTime } from "~/lib/time";

export function Profile({ character }: { character: Character }) {
  const { t } = useTranslation();
  const lang = useLang();
  const hydrated = useHydrated();
  const api = useWhispersApi();

  const seo = characterSeo(character, lang);
  const charStories = stories[character.id] || [];
  const chatHref = localize(hydrated && loadMode(character.id) === "history" ? `/${character.slug}/history/` : `/${character.slug}/`, lang);

  const [whispers, setWhispers] = useState<Whisper[] | null>(null);
  const [whisperErr, setWhisperErr] = useState(false);

  useEffect(() => {
    if (!api.enabled) {
      setWhispers([]);
      return;
    }
    let alive = true;
    api
      .getJson<WhisperPage>("/whispers")
      .then(({ whispers: list }) => {
        if (alive) setWhispers((list || []).filter((w) => w.ghost === character.id).slice(0, 3));
      })
      .catch(() => {
        if (alive) setWhisperErr(true);
      });
    return () => {
      alive = false;
    };
  }, [api, character.id]);

  return (
    <Page tab="chats" accent={character.accent}>
      <AppBar title={character.name} back={localize("/chats/", lang)} backLabel={t("backChats")} />
      <section style={{ "--accent": character.accent } as CSSProperties} className="grid gap-2.5">
        {character.banner ? (
          <img
            src={asset(character.banner)}
            alt=""
            className="block aspect-[3/1] w-full rounded-card border-[3px] border-ink object-cover shadow-[4px_4px_0_rgba(0,0,0,0.55)]"
          />
        ) : (
          <div
            role="img"
            aria-label={t("bannerSoon")}
            style={{
              background:
                "repeating-linear-gradient(135deg, color-mix(in srgb, var(--accent) 45%, #1b1d23) 0 18px, color-mix(in srgb, var(--accent) 30%, #1b1d23) 18px 36px)",
            }}
            className="grid aspect-[3/1] w-full place-items-center rounded-card border-[3px] border-ink font-comic text-[1.4rem] tracking-[0.04em] text-white shadow-[4px_4px_0_rgba(0,0,0,0.55)] [text-shadow:0_2px_0_rgba(0,0,0,0.45)]"
          >
            <span>{character.name}</span>
          </div>
        )}

        <div className="relative -mt-[34px] flex items-center gap-3 px-2.5">
          <img
            src={asset(character.head)}
            alt=""
            className="size-[76px] flex-none rounded-full border-[3px] border-[var(--accent)] bg-paper object-contain"
          />
          <div>
            <h2 className="mt-6 mb-0 text-[1.3rem] font-bold tracking-normal text-text normal-case">{character.name}</h2>
            <p className="mt-0.5 mb-0 text-[0.9rem] text-muted">{seo.tagline}</p>
          </div>
        </div>

        <p className="m-0 leading-normal">{seo.description}</p>

        <Link
          to={chatHref}
          className="justify-self-start rounded-full bg-[var(--accent)] px-[18px] py-2 font-bold text-ink no-underline"
        >
          {t("chatWith", { name: character.name })}
        </Link>

        <h2 className="mt-3 mb-0 text-[0.85rem] tracking-[0.06em] text-muted uppercase">{t("profileStories")}</h2>
        <div className="grid gap-1.5">
          {charStories.map((s, i) => (
            <details key={i} className="rounded-[10px] bg-panel px-3 py-2">
              <summary className="cursor-pointer font-comic">{s.title[lang] || s.title.en}</summary>
              <p className="mt-2 mb-0.5 text-[0.92rem] text-soft">{s.text[lang] || s.text.en}</p>
            </details>
          ))}
        </div>

        <h2 className="mt-3 mb-0 text-[0.85rem] tracking-[0.06em] text-muted uppercase">{t("profileWhispers")}</h2>
        <ul className="m-0 grid list-none gap-2 p-0">
          {whisperErr ? (
            <li className="text-[0.9rem] text-muted">{t("whisperError")}</li>
          ) : whispers && whispers.length === 0 ? (
            <li className="text-[0.9rem] text-muted">{t("whisperNone")}</li>
          ) : (
            whispers?.map((w) => (
              <li key={w.n}>
                <Link
                  to={localize(`/whispers/?n=${w.n}`, lang)}
                  className="grid gap-1 rounded-xl border-l-[3px] border-[var(--accent)] bg-panel px-3 py-2.5 text-inherit no-underline"
                >
                  <span>{(lang === "id" && w.text.id) || w.text.en}</span>
                  <time dateTime={new Date(w.t).toISOString()} className="text-xs text-muted">
                    {chatTime(w.t, lang)}
                  </time>
                </Link>
              </li>
            ))
          )}
        </ul>
        <Link to={localize("/whispers/", lang)} className="text-sm text-link no-underline hover:underline">
          {t("allWhispers")}
        </Link>
      </section>
    </Page>
  );
}
