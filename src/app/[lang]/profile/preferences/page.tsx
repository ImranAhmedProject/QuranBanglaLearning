import { Preferences } from "@/components/profile/Preferences";
import { getContent } from "@/lib/quran/server";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/profile/preferences", "preferences", ["আপনার ব্যক্তিগত পেজ।", "Your personal page.", "صفحتك الشخصية."], false);

export default async function Page({ params }: LangParams) {
  await pageContext(params);
  return <Preferences methods={getContent<{ id: number; name: string }[]>("prayer-methods")} />;
}
