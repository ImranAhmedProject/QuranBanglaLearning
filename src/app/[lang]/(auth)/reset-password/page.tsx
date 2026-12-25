import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPassword } from "@/components/auth/ResetPassword";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/reset-password", "resetTitle", ["নতুন পাসওয়ার্ড দিন।", "Set a new password.", "كلمة مرور جديدة."], false);

export default async function Page({ params }: LangParams) {
  const { t } = await pageContext(params);
  return <AuthShell title={t("resetTitle")}><Suspense><ResetPassword /></Suspense></AuthShell>;
}
