// The content JSON in the repo root, imported at build time. The files stay where they are because the Python tools
// (make_images, make_scenes, make_shard, sync_limits) and the edge Worker (/characters.json) read them there.
import charactersJson from "../../characters.json";
import siteJson from "../../site.json";
import storiesJson from "../../stories.json";

export type Lang = "en" | "id";
export type Localized<T = string> = { en: T; id: T };

export interface Character {
  id: string; // a number as text; it never changes (saved chats, progress and the Worker use it)
  name: string;
  slug: string; // public address, never changes
  image: string;
  stage: string;
  head: string;
  banner?: string;
  accent: string;
  status: string;
  statusId: string;
  greeting?: Localized;
  fallback?: Localized<string[]>;
  seo: { tagline: string; description: string; id: { tagline: string; description: string } };
  busy: Localized<string[]>;
  moods?: unknown;
}

export interface Site {
  url: string;
  name: string;
  title: string;
  description: string;
  titleId: string;
  descriptionId: string;
  themeColor: string;
  contactEmail?: string;
  ads: { client: string; slot: string; layoutKey: string; every: number };
}

export interface Story {
  title: Localized;
  text: Localized;
}

export const site = siteJson as Site;
export const characters = charactersJson.characters as Character[];
export const defaultCharacterId: string = charactersJson.default;
export const trouble = charactersJson.trouble as Localized;
export const stories = storiesJson as Record<string, Story[]>;

export const characterById = (id: string | undefined) => characters.find((c) => c.id === id);
export const characterBySlug = (slug: string | undefined) => characters.find((c) => c.slug === slug);

/** The link-preview picture (1:1 scene from tools/make_scenes.py). Pages that are not one ghost's use ghost 1. */
export const shareImage = (charId = "1") => `${site.url}/build/img/scenes/1_1/${charId}.jpg`;
export const SHARE_SIZE = 1080;
