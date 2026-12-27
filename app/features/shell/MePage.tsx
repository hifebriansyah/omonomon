// The Me page (/me/ and /id/me/, was assets/scripts/shell/me.js): account (Google sign-in), language switch, 3D scenes
// toggle, notifications, nickname, and links to Loved whispers and Privacy.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";
import { useHydrated } from "~/components/ClientOnly";
import { Page } from "~/components/Page";
import { AccountPanel } from "~/features/account/AccountPanel";
import { NotifyToggle } from "~/features/account/NotifyToggle";
import { canUse3D } from "~/features/three/kit";
import { is3dEnabled, set3d } from "~/features/three/prefs3d";
import { nickname, randomNickname, setNickname } from "~/features/whispers/identity";
import { lovedList } from "~/features/whispers/loved-store";
import type { Lang } from "~/lib/content";
import { localize, useLang } from "~/lib/lang";
import { KEYS, setText } from "~/lib/storage";

const SECTION_HEADING = "mt-[18px] mb-2 text-[0.85rem] tracking-[0.06em] text-muted uppercase";

export function MePage() {
  const { t } = useTranslation();
  const lang = useLang();
  const hydrated = useHydrated();
  const location = useLocation();
  const navigate = useNavigate();

  const [threeOn, setThreeOn] = useState(false);
  const [nick, setNick] = useState("");
  const [nickNote, setNickNote] = useState<{ key: "meNickNote" | "meNickBad" | "meNickSaved"; bad: boolean }>({
    key: "meNickNote",
    bad: false,
  });
  const [lovedCount, setLovedCount] = useState(0);

  useEffect(() => {
    setThreeOn(is3dEnabled());
    setNick(nickname());
    setLovedCount(lovedList().length);
  }, []);

  const switchLang = (next: Lang) => {
    if (next === lang) return;
    setText(KEYS.lang, next);
    navigate(localize(location.pathname, next));
  };

  return (
    <Page tab="me">
      <section className="pt-2">
        <AccountPanel />

        <h2 className={SECTION_HEADING}>{t("meLanguage")}</h2>
        <div role="group" aria-label={t("meLanguage")} className="mb-1 flex gap-2">
          {(
            [
              ["en", t("languageEnglish")],
              ["id", t("languageIndonesian")],
            ] as const
          ).map(([code, label]) => {
            const active = lang === code;
            return (
              <button
                key={code}
                type="button"
                aria-pressed={active}
                onClick={() => switchLang(code)}
                className={`cursor-pointer rounded-[10px] border px-3.5 py-2 font-[inherit] text-[0.85rem] text-text ${
                  active ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]" : "border-[#4a4f5c] bg-transparent hover:bg-white/8"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <h2 className={SECTION_HEADING}>{t("me3d")}</h2>
        <p className="my-2">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={hydrated && threeOn}
              disabled={!hydrated || !canUse3D()}
              onChange={(e) => {
                setThreeOn(e.target.checked);
                set3d(e.target.checked);
              }}
              className="size-4 accent-[var(--accent)]"
            />
            <span>{t("me3dLabel")}</span>
          </label>
        </p>

        <h2 className={SECTION_HEADING}>{t("meNotify")}</h2>
        <NotifyToggle />

        <h2 className={SECTION_HEADING} id="nickLabel">
          {t("meNickname")}
        </h2>
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            const saved = setNickname(nick);
            if (!saved) {
              setNickNote({ key: "meNickBad", bad: true });
              return;
            }
            setNick(saved);
            setNickNote({ key: "meNickSaved", bad: false });
          }}
          className="mb-1 flex gap-2"
        >
          <input
            type="text"
            maxLength={24}
            aria-labelledby="nickLabel"
            value={nick}
            onChange={(e) => {
              setNick(e.target.value);
              setNickNote({ key: "meNickNote", bad: false });
            }}
            className="min-w-0 flex-1 rounded-[10px] border border-edge bg-panel px-3 py-2 font-[inherit] text-text"
          />
          <button
            type="submit"
            className="cursor-pointer rounded-[10px] border border-[#4a4f5c] bg-transparent px-3 py-2 font-[inherit] text-[0.85rem] text-text hover:bg-white/8"
          >
            {t("meSave")}
          </button>
          <button
            type="button"
            onClick={() => {
              const saved = setNickname(randomNickname()) || "";
              setNick(saved);
              setNickNote({ key: "meNickSaved", bad: false });
            }}
            className="cursor-pointer rounded-[10px] border border-[#4a4f5c] bg-transparent px-3 py-2 font-[inherit] text-[0.85rem] text-text hover:bg-white/8"
          >
            {t("meRandom")}
          </button>
        </form>
        <p className={`mt-0 mb-1 text-[0.8rem] ${nickNote.bad ? "text-[#ff8a80]" : "text-muted"}`}>{t(nickNote.key)}</p>

        <ul className="mx-0 mt-[18px] mb-0 list-none p-0">
          <li>
            <Link to={localize("/loved/", lang)} className="block border-b border-line px-1 py-3 text-text no-underline hover:bg-row">
              <span>{t("meLoved")}</span>{" "}
              {hydrated && lovedCount > 0 && <span className="text-muted">{`· ${lovedCount}`}</span>}
            </Link>
          </li>
          <li>
            <Link to={localize("/privacy/", lang)} className="block border-b border-line px-1 py-3 text-text no-underline hover:bg-row">
              {t("mePrivacy")}
            </Link>
          </li>
        </ul>
      </section>
    </Page>
  );
}
