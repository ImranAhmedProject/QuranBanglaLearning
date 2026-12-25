"use client";
import { sendEmailVerification } from "firebase/auth";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { authErrorKey } from "@/lib/firebase/errors";
import type { MessageKey } from "@/lib/i18n/messages";
import { RequireAuth } from "./RequireAuth";

export function VerifyEmail() {
  const { t, href } = useLocale();
  const { user } = useAuth();
  const [message, setMessage] = useState<MessageKey | null>(null);
  const [verified, setVerified] = useState(false);

  return (
    <RequireAuth>
      {user && (verified || user.emailVerified) ? (
        <><p className="notice">{t("verified")}</p><Link className="btn" href={href("/profile")}>{t("profile")}</Link></>
      ) : (
        <>
          <p className="notice">{t("notVerified")} <strong>{user?.email}</strong></p>
          <button className="btn" onClick={() => user && sendEmailVerification(user).then(() => setMessage("verifySent")).catch((e) => setMessage(authErrorKey(e)))}>{t("resend")}</button>
          <button className="btn ghost" onClick={() => user?.reload().then(() => setVerified(user.emailVerified))}>{t("verify")}</button>
          {message && <p className="notice" role="status">{t(message)}</p>}
        </>
      )}
    </RequireAuth>
  );
}
