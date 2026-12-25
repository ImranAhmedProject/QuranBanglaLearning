import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/forgot-password", "forgot", ["পাসওয়ার্ড রিসেট করুন।", "Reset your password.", "استعادة كلمة المرور."], false);

export default async function Page({ params }: LangParams) {
  const { t } = await pageContext(params);
  return <AuthShell title={t("forgot")}><AuthForm mode="forgot" /></AuthShell>;
}
