import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/register", "register", ["বিনামূল্যে অ্যাকাউন্ট খুলুন।", "Create a free account.", "أنشئ حسابًا."], false);

export default async function Page({ params }: LangParams) {
  const { t } = await pageContext(params);
  return <AuthShell title={t("register")}><AuthForm mode="register" /></AuthShell>;
}
