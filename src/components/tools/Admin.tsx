"use client";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, Timestamp } from "firebase/firestore";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { db } from "@/lib/firebase/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { loadExams, type Exam } from "./Exams";

interface Contact { id: string; name: string; email: string; message: string }

function Panel({ uid }: { uid: string }) {
  const { t, n } = useLocale();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [data, setData] = useState<{ exams: Exam[]; inbox: Contact[]; subscribers: string[] }>({ exams: [], inbox: [], subscribers: [] });
  const [message, setMessage] = useState<MessageKey | null>(null);

  const load = useCallback(async () => {
    const recent = (name: string) => getDocs(query(collection(db(), name), orderBy("createdAt", "desc"), limit(100)));
    const [exams, inbox, list] = await Promise.all([loadExams(), recent("contactMessages").catch(() => null), recent("newsletter").catch(() => null)]);
    return {
      exams,
      inbox: inbox?.docs.map((d) => ({ id: d.id, ...d.data() }) as Contact) ?? [],
      subscribers: list?.docs.map((d) => String(d.data().email)) ?? [],
    };
  }, []);

  useEffect(() => {
    getDoc(doc(db(), "admins", uid))
      .then(async (snapshot) => {
        const isAdmin = snapshot.data()?.isAdmin === true;
        setAllowed(isAdmin);
        if (isAdmin) setData(await load());
      })
      .catch(() => setAllowed(false));
  }, [uid, load]);

  if (allowed === null) return <p role="status">{t("loading")}</p>;
  if (!allowed) return <p className="notice">{t("notAdmin")}</p>;

  const run = (action: () => Promise<unknown>) =>
    action().then(async () => { setData(await load()); setMessage("saved"); }).catch(() => setMessage("genericAuthError"));

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const f = new FormData(form);
    const value = (key: string) => String(f.get(key) ?? "").trim();
    const minutes = Number(value("durationMinutes"));
    const questions = Number(value("questionCount"));
    void run(async () => {
      await addDoc(collection(db(), "exams"), {
        title: value("title"), link: value("link"), createdAt: serverTimestamp(), createdBy: uid,
        ...(value("description") && { description: value("description") }),
        ...(minutes > 0 && { durationMinutes: minutes }),
        ...(questions > 0 && { questionCount: questions }),
        ...(value("publishAt") && { publishAt: Timestamp.fromDate(new Date(value("publishAt"))) }),
      });
      form.reset();
    });
  };

  return (
    <div className="stack">
      {message && <p className="notice" role="status">{t(message)}</p>}
      <form className="card stack" onSubmit={add}>
        <h2>{t("addExam")}</h2>
        <label className="field">{t("title")}<input className="input" name="title" maxLength={200} required /></label>
        <label className="field">{t("description")}<textarea className="textarea" name="description" maxLength={1000} /></label>
        <label className="field">{t("link")}<input className="input" name="link" type="url" pattern="https?://.+" maxLength={2048} required /></label>
        <label className="field">{t("duration")}<input className="input" name="durationMinutes" type="number" min={1} max={999} /></label>
        <label className="field">{t("questionCount")}<input className="input" name="questionCount" type="number" min={1} max={999} /></label>
        <label className="field">{t("publishAt")}<input className="input" name="publishAt" type="datetime-local" /></label>
        <button className="btn">{t("save")}</button>
      </form>
      {data.exams.length === 0 && <p className="muted">{t("exams_empty_admin")}</p>}
      {data.exams.map((exam) => (
        <div key={exam.id} className="card row between">
          <strong>{exam.title}</strong>
          <button className="btn danger" onClick={() => run(() => deleteDoc(doc(db(), "exams", exam.id)))}>{t("delete")}</button>
        </div>
      ))}
      <h2>{t("inbox")} ({n(data.inbox.length)})</h2>
      {data.inbox.map((m) => (
        <div key={m.id} className="card stack"><strong>{m.name} · <a href={`mailto:${m.email}`}>{m.email}</a></strong><p>{m.message}</p></div>
      ))}
      <h2>{t("subscribers")} ({n(data.subscribers.length)})</h2>
      <p style={{ overflowWrap: "anywhere" }}>{data.subscribers.join(", ")}</p>
    </div>
  );
}

function Signed() {
  const { user } = useAuth();
  return user ? <Panel key={user.uid} uid={user.uid} /> : null;
}

export const Admin = () => <RequireAuth><Signed /></RequireAuth>;
