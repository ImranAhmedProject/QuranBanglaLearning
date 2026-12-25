import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/login", "login", ["সাইন ইন করে বুকমার্ক ও অগ্রগতি সব ডিভাইসে রাখুন।", "Sign in to sync bookmarks and progress.", "سجّل الدخول لمزامنة بياناتك."], false);

export default async function Page({ params }: LangParams) {
  const { t } = await pageContext(params);
  return <AuthShell title={t("login")}><AuthForm mode="login" /></AuthShell>;
}
