"use client";
import Link from "next/link";
import { useLocale } from "@/components/providers/LocaleProvider";
import { intlLocale } from "@/lib/i18n/config";
import type { MessageKey } from "@/lib/i18n/messages";
import { live } from "@/lib/library/model";
import { bestStreak, completedSurahs, currentStreak, dateKey, lastDays } from "@/lib/library/stats";
import { useLibrary } from "@/lib/library/store";
import styles from "./Profile.module.css";

interface SurahLite { n: number; count: number; slug: string; bn: string; name: string }

function Chart({ days, label }: { days: { date: Date; minutes: number }[]; label: string }) {
  const { lang, n, t } = useLocale();
  const max = Math.max(1, ...days.map((d) => d.minutes));
  const every = days.length > 10 ? 6 : 1;
  return (
    <section className="card stack">
      <h2>{label}</h2>
      <ol className={styles.chart}>
        {days.map(({ date, minutes }, i) => {
          const day = date.toLocaleDateString(intlLocale(lang), { day: "numeric", month: "short" });
          return (
            <li key={day} title={`${day}: ${minutes} ${t("minutes")}`}>
              <i style={{ height: `${(minutes / max) * 100}%` }} aria-hidden />
              <span className="sr-only">{day}: {n(minutes)} {t("minutes")}</span>
              <small aria-hidden>{(days.length - 1 - i) % every === 0 ? n(date.getDate()) : "\u00a0"}</small>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Statistics({ surahs, full = true }: { surahs: SurahLite[]; full?: boolean }) {
  const { t, lang, n, href } = useLocale();
  const activity = useLibrary((l) => l.activity);
  const read = useLibrary((l) => l.read);
  const goal = useLibrary((l) => l.prefs.dailyGoalMin);
  const done = completedSurahs(read, surahs);
  const ayahs = Object.keys(read).length;
  const streak = currentStreak(activity);
  const best = bestStreak(activity);
  const today = Math.round((activity[dateKey()] ?? 0) / 60);
  const total = Math.round(Object.values(activity).reduce((a, b) => a + b, 0) / 60);

  const tiles: [MessageKey, number][] = [["streak", streak], ["bestStreakL", best], ["minutesTotal", total], ["ayahsRead", ayahs], ["surahsDone", done.length]];
  const badges: [MessageKey, boolean][] = [
    ["badgeFirst", ayahs > 0], ["badgeWeek", best >= 7], ["badgeMonth", best >= 30], ["badge100", ayahs >= 100],
    ["badge1000", ayahs >= 1000], ["badgeSurah", done.length > 0], ["badgeKhatm", done.length === 114],
  ];

  return (
    <div className="stack">
      <section className="card stack">
        <div className="row between"><h2>{t("dailyGoal")}</h2><strong>{n(today)} / {n(goal)} {t("minutes")}</strong></div>
        <div className="meter" role="progressbar" aria-label={t("dailyGoal")} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(today, goal)}>
          <i style={{ width: `${Math.min(100, (today / goal) * 100)}%` }} />
        </div>
      </section>
      <div className={styles.stats}>
        {tiles.map(([label, value]) => <div key={label} className={styles.stat}><b>{n(value)}</b><span>{t(label)}</span></div>)}
      </div>
      <Chart label={t("weekly")} days={lastDays(activity, 7)} />
      {full && (
        <>
          <Chart label={t("monthly")} days={lastDays(activity, 30)} />
          <section className="stack">
            <h2>{t("badges")}</h2>
            <div className="tiles">
              {badges.map(([label, earned]) => <div key={label} className={styles.badge} data-earned={earned}><span aria-hidden>۞</span>{t(label)}</div>)}
            </div>
          </section>
          {done.length > 0 && (
            <section className="stack">
              <h2>{t("surahsDone")}</h2>
              <div className="row">
                {done.map((id) => <Link key={id} className="chip" href={href(`/surah/${surahs[id - 1].slug}`)}>{lang === "bn" ? surahs[id - 1].bn : surahs[id - 1].name}</Link>)}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

export function Dashboard({ surahs }: { surahs: SurahLite[] }) {
  const { t, lang, n, href } = useLocale();
  const last = useLibrary((l) => l.lastRead);
  const bookmarks = useLibrary((l) => l.bookmarks);
  const notes = useLibrary((l) => l.notes);
  const plans = useLibrary((l) => l.plans);
  const taraweeh = useLibrary((l) => l.taraweeh);
  const name = (id: number) => (lang === "bn" ? surahs[id - 1].bn : surahs[id - 1].name);
  const links: [MessageKey, string, number][] = [
    ["bookmarks", "/profile/bookmarks", live(bookmarks).length], ["notes", "/profile/notes", live(notes).length],
    ["activePlans", "/planner", live(plans).length], ["taraweeh", "/ramadan", Object.values(taraweeh.days).filter(Boolean).length],
  ];
  return (
    <div className="stack">
      <h1>{t("overview")}</h1>
      {last && (
        <Link className="card row between" href={href(`/surah/${surahs[last.s - 1].slug}#ayah-${last.a}`)}>
          <span><span className="muted small">{t("continueReading")}</span><br /><strong>{t("surah")} {name(last.s)} · {t("ayah")} {n(last.a)}</strong></span>
          <span className="btn">{t("startReading")}</span>
        </Link>
      )}
      <Statistics surahs={surahs} full={false} />
      <section className="stack">
        <h2>{t("activities")}</h2>
        <div className={styles.stats}>
          {links.map(([label, to, count]) => <Link key={label} className={styles.stat} href={href(to)}><b>{n(count)}</b><span>{t(label)}</span></Link>)}
        </div>
      </section>
      <div className="row">
        <Link className="btn ghost" href={href("/profile/statistics")}>{t("statistics")}</Link>
        <Link className="btn ghost" href={href("/profile/settings")}>{t("settings")}</Link>
      </div>
    </div>
  );
}
