"use client";
import { useState, type FormEvent } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { firebaseReady } from "@/lib/firebase/ready";
import { SITE } from "@/lib/site";

async function send(name: "newsletter" | "contactMessages", data: Record<string, string>) {
  if (!firebaseReady) throw new Error("not configured");
  const { submitForm } = await import("@/lib/firebase/forms");
  await submitForm(name, data);
}

function useSubmit(name: "newsletter" | "contactMessages") {
  const [status, setStatus] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]));
    if (data.website) return setStatus("sent"); // honeypot filled by bots only
    delete data.website;
    setStatus("busy");
    send(name, data).then(() => { form.reset(); setStatus("sent"); }).catch(() => setStatus("failed"));
  };
  return { status, onSubmit };
}

const Honeypot = () => <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="sr-only" />;

function Failed() {
  const { t } = useLocale();
  return <p className="notice" role="alert">{t("sendFailed")} <a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>;
}

export function ContactForm() {
  const { t } = useLocale();
  const { status, onSubmit } = useSubmit("contactMessages");
  return (
    <form className="card stack" onSubmit={onSubmit}>
      <label className="field">{t("name")}<input className="input" name="name" maxLength={100} autoComplete="name" required /></label>
      <label className="field">{t("email")}<input className="input" type="email" name="email" maxLength={200} autoComplete="email" required /></label>
      <label className="field">{t("message")}<textarea className="textarea" name="message" maxLength={2000} required /></label>
      <Honeypot />
      <button className="btn" disabled={status === "busy"}>{t("send")}</button>
      {status === "sent" && <p className="notice" role="status">{t("sent")}</p>}
      {status === "failed" && <Failed />}
    </form>
  );
}

export function NewsletterForm() {
  const { t } = useLocale();
  const { status, onSubmit } = useSubmit("newsletter");
  return (
    <form className="stack" onSubmit={onSubmit}>
      <div className="row">
        <input className="input" style={{ flex: "1 1 14rem", width: "auto" }} type="email" name="email" maxLength={200} placeholder={t("email")} aria-label={t("email")} autoComplete="email" required />
        <Honeypot />
        <button className="btn" disabled={status === "busy"}>{t("subscribe")}</button>
      </div>
      {status === "sent" && <p className="notice" role="status">{t("subscribed")}</p>}
      {status === "failed" && <Failed />}
    </form>
  );
}
