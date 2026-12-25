"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { live, type Plan } from "@/lib/library/model";
import { dateKey } from "@/lib/library/stats";
import { update, useLibrary } from "@/lib/library/store";
import { planPortion } from "@/lib/plan";

export function createPlan(title: string, days: number) {
  const id = `p${Date.now().toString(36)}`;
  const plan: Plan = { id, title, days, start: dateKey(), done: [], t: Date.now() };
  update((l) => ({ plans: { ...l.plans, [id]: plan } }));
}

const save = (plan: Plan) => update((l) => ({ plans: { ...l.plans, [plan.id]: { ...plan, t: Date.now() } } }));

export function Planner({ summary = false }: { summary?: boolean }) {
  const { t, n, href } = useLocale();
  const plans = useLibrary((l) => l.plans);
  const [days, setDays] = useState(30);
  const list = live(plans).map(([, plan]) => plan);
  const today = dateKey();

  return (
    <div className="stack">
      {list.length === 0 && <p className="muted">{t(summary ? "noPlansHome" : "noPlans")}</p>}
      {(summary ? list.slice(0, 1) : list).map((plan) => {
        const portion = planPortion(plan.days, plan.done.length);
        const doneToday = plan.done.includes(today);
        return (
          <article key={plan.id} className="card stack">
            <div className="row between">
              <h3>{plan.title}</h3>
              {!summary && <button className="icon-btn" aria-label={t("remove")} onClick={() => save({ ...plan, d: true })}><Trash2 size={18} /></button>}
            </div>
            <div className="meter" role="progressbar" aria-label={plan.title} aria-valuemin={0} aria-valuemax={plan.days} aria-valuenow={plan.done.length}>
              <i style={{ width: `${Math.min(100, (plan.done.length / plan.days) * 100)}%` }} />
            </div>
            <p className="small muted">{n(plan.done.length)} / {n(plan.days)} {t("days")}</p>
            {portion.complete ? (
              <p className="notice">{t("planComplete")}</p>
            ) : (
              <div className="row">
                <Link className="btn ghost" href={href(`/page/${portion.from}`)}>{t("todayPortion")}: {t("page")} {n(portion.from)}–{n(portion.to)}</Link>
                <button className="btn" disabled={doneToday} onClick={() => save({ ...plan, done: [...plan.done, today] })}>{t(doneToday ? "doneToday" : "markDone")}</button>
              </div>
            )}
          </article>
        );
      })}
      {summary ? (
        <Link className="btn ghost" href={href("/planner")}>{t("planner")}</Link>
      ) : (
        <form className="card stack" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const title = String(new FormData(form).get("title")).trim();
          createPlan(title || `${t("readingPlan")} · ${days} ${t("days")}`, days);
          form.reset();
        }}>
          <h2>{t("newPlan")}</h2>
          <label className="field">{t("planTitle")}<input className="input" name="title" maxLength={60} /></label>
          <label className="field">{t("planDays")}<input className="input" type="number" min={1} max={604} value={days} onChange={(e) => setDays(Math.min(604, Math.max(1, Number(e.target.value) || 1)))} /></label>
          <p className="small muted">≈ {n(Math.ceil(604 / days))} {t("pagesPerDay")}</p>
          <button className="btn">{t("create")}</button>
        </form>
      )}
    </div>
  );
}

export function PlanPresets() {
  const { t, n, href } = useLocale();
  const [created, setCreated] = useState<number | null>(null);
  return (
    <ul className="plain cards">
      {[7, 15, 30, 60, 90, 180, 365].map((days) => (
        <li key={days} className="card stack">
          <h2>{n(days)} {t("days")}</h2>
          <p className="muted">≈ {n(Math.ceil(604 / days))} {t("pagesPerDay")}</p>
          {created === days ? (
            <Link className="btn ghost" href={href("/planner")}>{t("planner")}</Link>
          ) : (
            <button className="btn" onClick={() => { createPlan(`${t("readingPlan")} · ${n(days)} ${t("days")}`, days); setCreated(days); }}>{t("startPlan")}</button>
          )}
        </li>
      ))}
    </ul>
  );
}
