import type { Route } from "./+types/chats";
import { HomeList } from "~/features/shell/HomeList";
import { named, pageHead, siteDescription } from "~/lib/head";
import { langOfPath, localize } from "~/lib/lang";

export const meta: Route.MetaFunction = ({ location }) => {
  const lang = langOfPath(location.pathname);
  return pageHead({ lang, path: localize("/chats/", lang), title: named(lang, "tabChats"), description: siteDescription(lang), indexed: false });
};

export default function Chats() {
  return <HomeList />;
}
