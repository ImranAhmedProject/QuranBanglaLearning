import { AuthShell } from "@/components/auth/AuthShell";
import { VerifyEmail } from "@/components/auth/VerifyEmail";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/verify-email", "verifyTitle", ["ইমেইল যাচাই করুন।", "Verify your email.", "تأكيد البريد."], false);

export default async function Page({ params }: LangParams) {
  const { t } = await pageContext(params);
  return <AuthShell title={t("verifyTitle")}><VerifyEmail /></AuthShell>;
}
