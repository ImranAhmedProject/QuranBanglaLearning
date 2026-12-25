"use client";
import { applyActionCode, confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { auth } from "@/lib/firebase/client";
import { authErrorKey } from "@/lib/firebase/errors";
import type { MessageKey } from "@/lib/i18n/messages";

/** Target of Firebase email links (password reset and email verification). */
export function ResetPassword() {
  const { t, href } = useLocale();
  const { ready } = useAuth();
  const params = useSearchParams();
  const code = params.get("oobCode");
  const verifying = params.get("mode") === "verifyEmail";
  const [status, setStatus] = useState<"checking" | "form" | "done" | "bad">("checking");
  const [error, setError] = useState<MessageKey | null>(null);

  useEffect(() => {
    if (!ready || !code) return;
    const check = verifying ? applyActionCode(auth(), code).then(() => "done" as const) : verifyPasswordResetCode(auth(), code).then(() => "form" as const);
    check.then(setStatus).catch(() => setStatus("bad"));
  }, [ready, code, verifying]);

  if (!ready) return <p className="notice">{t("authOff")}</p>;
  if (!code || status === "bad") return <><p className="notice" role="alert">{t("badLink")}</p><Link className="btn" href={href("/forgot-password")}>{t("sendReset")}</Link></>;
  if (status === "checking") return <p role="status">{t("loading")}</p>;
  if (status === "done") return <><p className="notice">{t(verifying ? "verified" : "resetDone")}</p><Link className="btn" href={href("/login")}>{t("login")}</Link></>;
  return (
    <form className="stack" onSubmit={(e) => {
      e.preventDefault();
      confirmPasswordReset(auth(), code, String(new FormData(e.currentTarget).get("password")))
        .then(() => setStatus("done"))
        .catch((reason) => setError(authErrorKey(reason)));
    }}>
      <label className="field">{t("newPassword")}<input className="input" type="password" name="password" minLength={8} autoComplete="new-password" required /></label>
      <button className="btn">{t("save")}</button>
      {error && <p className="notice error-text" role="alert">{t(error)}</p>}
    </form>
  );
}
