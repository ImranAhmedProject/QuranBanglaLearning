"use client";
import {
  createUserWithEmailAndPassword, getMultiFactorResolver, GoogleAuthProvider, sendEmailVerification,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, TotpMultiFactorGenerator, updateProfile,
  type MultiFactorError, type MultiFactorResolver,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ensureProfile } from "@/lib/firebase/account";
import { auth } from "@/lib/firebase/client";
import { authErrorKey } from "@/lib/firebase/errors";
import type { MessageKey } from "@/lib/i18n/messages";
import styles from "./Auth.module.css";

export function AuthForm({ mode }: { mode: "login" | "register" | "forgot" }) {
  const { t, href } = useLocale();
  const { user, ready } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ key: MessageKey; error: boolean } | null>(null);
  const [resolver, setResolver] = useState<MultiFactorResolver | null>(null);

  useEffect(() => {
    if (user && mode === "login" && !busy) router.replace(href("/profile"));
  }, [user, mode, busy, router, href]);

  if (!ready) return <p className="notice">{t("authOff")}</p>;

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      if ((error as { code?: string }).code === "auth/multi-factor-auth-required") {
        setResolver(getMultiFactorResolver(auth(), error as MultiFactorError));
      } else {
        setMessage({ key: authErrorKey(error), error: true });
      }
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    void run(async () => {
      if (mode === "forgot") {
        // Same message whether or not the account exists, so addresses cannot be probed.
        await sendPasswordResetEmail(auth(), email).catch((error) => {
          if (error.code !== "auth/user-not-found") throw error;
        });
        setMessage({ key: "resetSent", error: false });
      } else if (mode === "register") {
        const name = String(data.get("name")).trim();
        const { user: created } = await createUserWithEmailAndPassword(auth(), email, password);
        await updateProfile(created, { displayName: name });
        await ensureProfile(created, name).catch(() => {});
        await sendEmailVerification(created);
        router.push(href("/verify-email"));
      } else {
        await signInWithEmailAndPassword(auth(), email, password);
        router.push(href("/profile"));
      }
    });
  };

  const google = () => run(async () => {
    const { user: signed } = await signInWithPopup(auth(), new GoogleAuthProvider());
    await ensureProfile(signed).catch(() => {});
    router.push(href("/profile"));
  });

  if (resolver) {
    return (
      <form className="stack" onSubmit={(e) => {
        e.preventDefault();
        const code = String(new FormData(e.currentTarget).get("code"));
        void run(async () => {
          const hint = resolver.hints.find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID)!;
          await resolver.resolveSignIn(TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code));
          router.push(href("/profile"));
        });
      }}>
        <h2>{t("mfaTitle")}</h2>
        <label className="field">{t("mfaCode")}<input className="input" name="code" inputMode="numeric" pattern="\d{6}" autoComplete="one-time-code" required /></label>
        <button className="btn" disabled={busy}>{t("verify")}</button>
        {message && <p className="notice error-text" role="alert">{t(message.key)}</p>}
      </form>
    );
  }

  return (
    <div className="stack">
      <form className="stack" onSubmit={submit}>
        {mode === "register" && <label className="field">{t("name")}<input className="input" name="name" autoComplete="name" maxLength={80} required /></label>}
        <label className="field">{t("email")}<input className="input" type="email" name="email" autoComplete="email" required /></label>
        {mode !== "forgot" && (
          <label className="field">{t(mode === "register" ? "newPassword" : "password")}
            <input className="input" type="password" name="password" minLength={mode === "register" ? 8 : undefined}
              autoComplete={mode === "register" ? "new-password" : "current-password"} required />
          </label>
        )}
        <button className="btn" disabled={busy}>{t(mode === "forgot" ? "sendReset" : mode)}</button>
      </form>
      {mode !== "forgot" && <button className="btn ghost" onClick={google} disabled={busy}>{t("google")}</button>}
      {message && <p className={`notice ${message.error ? "error-text" : ""}`} role="alert">{t(message.key)}</p>}
      <div className={styles.links}>
        {mode !== "login" && <Link href={href("/login")}>{t("login")}</Link>}
        {mode !== "register" && <Link href={href("/register")}>{t("register")}</Link>}
        {mode === "login" && <Link href={href("/forgot-password")}>{t("forgot")}</Link>}
      </div>
    </div>
  );
}
