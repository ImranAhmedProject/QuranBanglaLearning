"use client";
import { EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, type User } from "firebase/auth";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { deleteAccount } from "@/lib/firebase/account";
import { authErrorKey } from "@/lib/firebase/errors";
import type { MessageKey } from "@/lib/i18n/messages";
import { emptyLibrary } from "@/lib/library/model";
import { getLibrary, setLibrary } from "@/lib/library/store";

function DeleteForm({ user, onDeleted }: { user: User; onDeleted: () => void }) {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const usesPassword = user.providerData.some((p) => p.providerId === "password");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (data.get("confirm") !== "DELETE") return setError("typeDelete");
    setBusy(true);
    setError(null);
    try {
      if (usesPassword) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, String(data.get("password"))));
      else await reauthenticateWithPopup(user, new GoogleAuthProvider());
      setLibrary({ ...getLibrary(), owner: null }); // stops the background sync from re-creating the document
      await deleteAccount(user);
      setLibrary(emptyLibrary());
      onDeleted();
    } catch (reason) {
      setError(authErrorKey(reason));
      setBusy(false);
    }
  };

  return (
    <form className="card stack" onSubmit={submit}>
      <h2 className="error-text">{t("deleteAccount")}</h2>
      <p>{t("deleteWarn")}</p>
      {usesPassword && <label className="field">{t("currentPassword")}<input className="input" type="password" name="password" autoComplete="current-password" required /></label>}
      <label className="field">{t("typeDelete")}<input className="input" name="confirm" autoComplete="off" required /></label>
      <button className="btn danger" disabled={busy}>{t("deleteAccount")}</button>
      {error && <p className="notice error-text" role="alert">{t(error)}</p>}
    </form>
  );
}

export function AccountSettings() {
  const { t, href } = useLocale();
  const { user, loading } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const download = () => {
    const blob = new Blob([JSON.stringify(getLibrary(), null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "quran-bangla-data.json";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <>
      <h1>{t("settings")}</h1>
      {!user && !loading && deleted && <p className="notice" role="status">{t("deleted")}</p>}
      <section className="card stack">
        <div className="row">
          <Link className="btn ghost" href={href("/profile/preferences")}>{t("preferences")}</Link>
          <Link className="btn ghost" href={href("/profile/security")}>{t("security")}</Link>
          <Link className="btn ghost" href={href("/privacy")}>{t("privacy")}</Link>
        </div>
        <button className="btn" onClick={download}>{t("exportData")}</button>
        {confirming ? (
          <div className="stack">
            <p className="notice">{t("confirmClear")}</p>
            <div className="row">
              <button className="btn danger" onClick={() => { setLibrary(emptyLibrary()); setConfirming(false); }}>{t("confirm")}</button>
              <button className="btn ghost" onClick={() => setConfirming(false)}>{t("cancel")}</button>
            </div>
          </div>
        ) : (
          <button className="btn ghost" onClick={() => setConfirming(true)}>{t("clearLocal")}</button>
        )}
      </section>
      {user && <DeleteForm key={user.uid} user={user} onDeleted={() => setDeleted(true)} />}
    </>
  );
}
