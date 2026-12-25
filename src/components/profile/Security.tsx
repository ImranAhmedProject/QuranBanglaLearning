"use client";
import {
  EmailAuthProvider, multiFactor, reauthenticateWithCredential, sendEmailVerification, signOut, TotpMultiFactorGenerator,
  updatePassword, type TotpSecret, type User,
} from "firebase/auth";
import { useState } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { auth } from "@/lib/firebase/client";
import { authErrorKey } from "@/lib/firebase/errors";
import type { MessageKey } from "@/lib/i18n/messages";

function Panel({ user }: { user: User }) {
  const { t } = useLocale();
  const [message, setMessage] = useState<MessageKey | null>(null);
  const [secret, setSecret] = useState<TotpSecret | null>(null);
  const [factors, setFactors] = useState(() => multiFactor(user).enrolledFactors);
  const usesPassword = user.providerData.some((p) => p.providerId === "password");

  const run = async (action: () => Promise<unknown>, done?: MessageKey) => {
    setMessage(null);
    try {
      await action();
      if (done) setMessage(done);
    } catch (error) {
      const code = (error as { code?: string }).code;
      setMessage(code === "auth/operation-not-allowed" ? "mfaUnavailable" : authErrorKey(error));
    }
  };

  return (
    <>
      {message && <p className="notice" role="status">{t(message)}</p>}
      <section className="card stack">
        <h2>{t("verifyTitle")}</h2>
        <p>{user.email} — {t(user.emailVerified ? "verified" : "notVerified")}</p>
        {!user.emailVerified && <button className="btn ghost" onClick={() => run(() => sendEmailVerification(user), "verifySent")}>{t("resend")}</button>}
      </section>

      {usesPassword && (
        <form className="card stack" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          void run(async () => {
            await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, String(data.get("current"))));
            await updatePassword(user, String(data.get("next")));
            form.reset();
          }, "passwordChanged");
        }}>
          <h2>{t("changePassword")}</h2>
          <label className="field">{t("currentPassword")}<input className="input" type="password" name="current" autoComplete="current-password" required /></label>
          <label className="field">{t("newPassword")}<input className="input" type="password" name="next" minLength={8} autoComplete="new-password" required /></label>
          <button className="btn">{t("save")}</button>
        </form>
      )}

      <section className="card stack">
        <h2>{t("mfaTitle")}</h2>
        {factors.length > 0 ? (
          <>
            <p className="notice">{t("mfaOn")}</p>
            <button className="btn ghost" onClick={() => run(async () => { await multiFactor(user).unenroll(factors[0]); setFactors(multiFactor(user).enrolledFactors); })}>{t("mfaDisable")}</button>
          </>
        ) : !user.emailVerified ? (
          <p className="muted">{t("mfaNeedsVerify")}</p>
        ) : !secret ? (
          <button className="btn" onClick={() => run(async () => setSecret(await TotpMultiFactorGenerator.generateSecret(await multiFactor(user).getSession())))}>{t("mfaEnable")}</button>
        ) : (
          <form className="stack" onSubmit={(e) => {
            e.preventDefault();
            const code = String(new FormData(e.currentTarget).get("code"));
            void run(async () => {
              await multiFactor(user).enroll(TotpMultiFactorGenerator.assertionForEnrollment(secret, code), "Authenticator");
              setFactors(multiFactor(user).enrolledFactors);
              setSecret(null);
            });
          }}>
            <p>{t("mfaSecret")}</p>
            <code style={{ overflowWrap: "anywhere" }}>{secret.secretKey}</code>
            <a className="btn ghost" href={secret.generateQrCodeUrl(user.email ?? "account", "Quran Bangla")}>{t("openAuthenticator")}</a>
            <label className="field">{t("mfaCode")}<input className="input" name="code" inputMode="numeric" pattern="\d{6}" required /></label>
            <button className="btn">{t("verify")}</button>
          </form>
        )}
      </section>

      <button className="btn ghost" onClick={() => run(() => signOut(auth()))}>{t("logout")}</button>
    </>
  );
}

function Loaded() {
  const { user } = useAuth();
  return user ? <Panel key={user.uid} user={user} /> : null;
}

export function Security() {
  const { t } = useLocale();
  return <><h1>{t("security")}</h1><RequireAuth><Loaded /></RequireAuth></>;
}
