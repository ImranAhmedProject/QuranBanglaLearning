import { SavedList } from "@/components/profile/SavedList";
import { liteSurahs } from "@/lib/quran/lite";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/profile/bookmarks", "bookmarks", ["আপনার ব্যক্তিগত পেজ।", "Your personal page.", "صفحتك الشخصية."], false);

export default async function Page({ params }: LangParams) {
  await pageContext(params);
  return <SavedList kind="bookmarks" surahs={liteSurahs()} />;
}
