"use client";
import { collection, getDocs, limit, orderBy, query, type Timestamp } from "firebase/firestore";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { db } from "@/lib/firebase/client";
import { firebaseReady } from "@/lib/firebase/ready";
import { intlLocale } from "@/lib/i18n/config";
import { useNow } from "./useNow";

export interface Exam {
  id: string; title: string; description?: string; link: string;
  durationMinutes?: number; questionCount?: number; publishAt?: Timestamp;
}

export const loadExams = async () =>
  (await getDocs(query(collection(db(), "exams"), orderBy("createdAt", "desc"), limit(50)))).docs.map((d) => ({ id: d.id, ...d.data() }) as Exam);

export function Exams() {
  const { t, lang, n } = useLocale();
  const now = useNow();
  const [state, setState] = useState<{ list: Exam[] | null; failed: boolean }>({ list: null, failed: false });

  useEffect(() => {
    if (!firebaseReady) return;
    loadExams().then((list) => setState({ list, failed: false })).catch(() => setState({ list: [], failed: true }));
  }, []);

  if (!firebaseReady) return <p className="notice">{t("authOff")}</p>;
  if (!state.list) return <p role="status">{t("loading")}</p>;
  if (state.failed) return <p className="notice" role="alert">{t("sourceUnavailable")}</p>;
  if (!state.list.length) return <p className="notice">{t("noExams")}</p>;

  return (
    <ul className="plain cards">
      {state.list.map((exam) => {
        const opens = exam.publishAt?.toDate();
        const locked = Boolean(opens && now && opens > now);
        return (
          <li key={exam.id} className="card stack">
            <h2>{exam.title}</h2>
            {exam.description && <p className="muted">{exam.description}</p>}
            <p className="small">
              {exam.durationMinutes ? `${n(exam.durationMinutes)} ${t("minutesShort")}` : ""} {exam.questionCount ? `· ${n(exam.questionCount)} ${t("questions")}` : ""}
            </p>
            {locked ? (
              <p className="notice">{t("startsIn")}: {opens!.toLocaleString(intlLocale(lang), { dateStyle: "medium", timeStyle: "short" })}</p>
            ) : /^https?:\/\//i.test(exam.link) ? (
              <a className="btn" href={exam.link} target="_blank" rel="noopener noreferrer">{t("takeExam")}</a>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
