// Every address the site pre-renders, in both languages. Read by react-router.config.ts (prerender), scripts/postbuild.ts
// (sitemap.xml, robots.txt, .htaccess) and checked against the route table. Only reads the content JSON in the repo root.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const readJson = (path: string) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));

export type Lang = "en" | "id";
export interface SitePath {
  path: string; // "/pocomon/" or "/id/pocomon/" (without BASE_PATH)
  lang: Lang;
  indexed: boolean; // in the sitemap, robots "index"
  alternate: string; // the same page in the other language
}

export function publicPaths(): SitePath[] {
  const characters: { slug: string }[] = readJson("characters.json").characters;
  const pages: [string, boolean][] = [
    ["/", true],
    ["/chats/", false],
    ...characters.flatMap((c): [string, boolean][] => [
      [`/${c.slug}/`, true],
      [`/${c.slug}/history/`, false],
      [`/${c.slug}/profile/`, true],
      [`/whispers/${c.slug}/`, false],
    ]),
    ["/whispers/", false],
    ["/loved/", false],
    ["/me/", false],
    ["/privacy/", true],
  ];
  return pages.flatMap(([path, indexed]) => [
    { path, lang: "en" as const, indexed, alternate: `/id${path}` },
    { path: `/id${path}`, lang: "id" as const, indexed, alternate: path },
  ]);
}
