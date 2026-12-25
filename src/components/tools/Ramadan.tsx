"use client";
import { useMemo } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ramadanStatus } from "@/lib/hijri";
import { update, useLibrary } from "@/lib/library/store";
import { PrayerTimes } from "./PrayerTimes";
import { useNow } from "./useNow";
import { usePrayerTimes } from "./usePrayerTimes";
import styles from "./Tools.module.css";

export function Ramadan() {
  const { t, n } = useLocale();
  const now = useNow();
  const today = now?.toDateString();
  const status = useMemo(() => (today ? ramadanStatus(new Date(today)) : null), [today]);
  const taraweeh = useLibrary((l) => l.taraweeh);
  const place = useLibrary((l) => l.prefs.place);
  const method = useLibrary((l) => l.prefs.prayerMethod);
  const { times } = usePrayerTimes(place, method);
  const total = Object.values(taraweeh.days).reduce((a, b) => a + b, 0);

  return (
    <div className="stack">
      {status && (
        <div className={styles.hero}>
          <span>{t(status.inRamadan ? "ramadanDay" : "ramadanIn")}</span>
          <strong>{n(status.inRamadan ? status.day : status.daysUntil)}</strong>
          <small>{t("hijriNote")}</small>
        </div>
      )}
      {times && (
        <div className={styles.city}>
          <p className="card">{t("suhoorEnds")}: <strong>{times.Fajr.slice(0, 5)}</strong></p>
          <p className="card">{t("iftar")}: <strong>{times.Maghrib.slice(0, 5)}</strong></p>
        </div>
      )}
      <section className="card stack">
        <h2>{t("taraweeh")}</h2>
        <label className="row">{t("rakatGoal")}
          <select className="select" value={taraweeh.goal} onChange={(e) => update((l) => ({ taraweeh: { ...l.taraweeh, goal: Number(e.target.value) } }))}>
            {[8, 12, 20].map((v) => <option key={v} value={v}>{n(v)}</option>)}
          </select>
        </label>
        <div className={styles.days}>
          {Array.from({ length: 30 }, (_, i) => String(i + 1)).map((day) => (
            <button key={day} aria-pressed={Boolean(taraweeh.days[day])} aria-label={`${t("days")} ${day}`}
              onClick={() => update((l) => ({ taraweeh: { ...l.taraweeh, days: { ...l.taraweeh.days, [day]: l.taraweeh.days[day] ? 0 : l.taraweeh.goal } } }))}>
              <span>{n(Number(day))}</span>
              <small>{taraweeh.days[day] ? n(taraweeh.days[day]) : ""}</small>
            </button>
          ))}
        </div>
        <p><strong>{n(total)}</strong> / {n(taraweeh.goal * 30)}</p>
      </section>
      <section className="stack"><h2>{t("prayerTimes")}</h2><PrayerTimes /></section>
    </div>
  );
}
