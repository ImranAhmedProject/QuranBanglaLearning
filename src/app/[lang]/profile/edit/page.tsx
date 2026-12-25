import { EditProfile } from "@/components/profile/EditProfile";
import { liteSurahs } from "@/lib/quran/lite";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/profile/edit", "editProfile", ["আপনার ব্যক্তিগত পেজ।", "Your personal page.", "صفحتك الشخصية."], false);

export default async function Page({ params }: LangParams) {
  await pageContext(params);
  return <EditProfile surahs={liteSurahs()} />;
}
