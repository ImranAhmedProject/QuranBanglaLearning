import { InfoPage } from "@/components/info/InfoPage";
import Link from "next/link";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/account-deletion", "accountDeletion", ["অ্যাকাউন্ট ও ডেটা মুছে ফেলার নিয়ম।", "How to delete your account and data.", "حذف الحساب والبيانات."]);

export default async function Page({ params }: LangParams) {
  const { lang, t, href } = await pageContext(params);
  return <InfoPage lang={lang} id="deletion" path="/account-deletion" title="accountDeletion" legal><Link className="btn" href={href("/profile/settings")}>{t("deleteAccount")}</Link></InfoPage>;
}
