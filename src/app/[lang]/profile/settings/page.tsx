import { AccountSettings } from "@/components/profile/AccountSettings";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/profile/settings", "settings", ["আপনার ব্যক্তিগত পেজ।", "Your personal page.", "صفحتك الشخصية."], false);

export default async function Page({ params }: LangParams) {
  await pageContext(params);
  return <AccountSettings />;
}
