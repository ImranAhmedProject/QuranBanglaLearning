"use client";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { MessageKey } from "@/lib/i18n/messages";
import { setPrefs, useLibrary } from "@/lib/library/store";
import { useNow } from "./useNow";
import { fetchByCity, nextPrayer, PRAYERS, usePrayerTimes, type PrayerName } from "./usePrayerTimes";
import styles from "./Tools.module.css";

export const prayerKey = (name: PrayerName) => name.toLowerCase() as MessageKey;

export function LocationPicker() {
  const { t } = useLocale();
  const method = useLibrary((l) => l.prefs.prayerMethod);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const locate = () => {
    setError(false);
    if (!navigator.geolocation) return setError(true);
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setBusy(false); setPrefs({ place: { lat: coords.latitude, lon: coords.longitude, label: `${coords.latitude.toFixed(2)}, ${coords.longitude.toFixed(2)}` } }); },
      () => { setBusy(false); setError(true); },
      { timeout: 12000 },
    );
  };

  return (
    <div className="stack">
      <button className="btn" onClick={locate} disabled={busy}><MapPin size={18} /> {t("myLocation")}</button>
      <form className={styles.city} onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setBusy(true);
        setError(false);
        fetchByCity(String(data.get("city")), String(data.get("country")), method)
          .then((place) => setPrefs({ place }))
          .catch(() => setError(true))
          .finally(() => setBusy(false));
      }}>
        <input className="input" name="city" placeholder={t("city")} aria-label={t("city")} required maxLength={60} />
        <input className="input" name="country" placeholder={t("country")} aria-label={t("country")} defaultValue="Bangladesh" required maxLength={60} />
        <button className="btn ghost" disabled={busy}>{t("search")}</button>
      </form>
      {error && <p className="notice" role="alert">{t("locationDenied")}</p>}
    </div>
  );
}

export function PrayerTimes({ compact = false }: { compact?: boolean }) {
  const { t, href, n } = useLocale();
  const place = useLibrary((l) => l.prefs.place);
  const method = useLibrary((l) => l.prefs.prayerMethod);
  const { times, loading, failed } = usePrayerTimes(place, method);
  const now = useNow();
  const next = times && now ? nextPrayer(times, now) : null;

  if (!place) {
    return compact ? (
      <div className="stack"><p className="muted">{t("setLocation")}</p><Link className="btn ghost" href={href("/prayer-times")}>{t("prayerTimes")}</Link></div>
    ) : (
      <div className="card stack"><p>{t("setLocation")}</p><LocationPicker /></div>
    );
  }
  return (
    <div className="stack">
      <div className="row between">
        <span><MapPin size={16} aria-hidden /> {place.label}</span>
        {!compact && <button className="btn ghost" onClick={() => setPrefs({ place: null })}>{t("clearPlace")}</button>}
      </div>
      {loading && <p role="status">{t("loading")}</p>}
      {failed && <p className="notice" role="alert">{t("sourceUnavailable")}</p>}
      {next && (
        <p className={styles.next}>{t("nextPrayer")}: <strong>{t(prayerKey(next.name))}</strong> — {n(Math.floor(next.inMinutes / 60))}:{String(next.inMinutes % 60).padStart(2, "0").replace(/\d/g, (d) => n(Number(d)))}</p>
      )}
      {times && (
        <ul className={`plain ${styles.times}`}>
          {PRAYERS.map((name) => (
            <li key={name} aria-current={next?.name === name ? "true" : undefined}><span>{t(prayerKey(name))}</span><strong>{times[name].slice(0, 5)}</strong></li>
          ))}
        </ul>
      )}
      {compact && <Link className="btn ghost" href={href("/prayer-times")}>{t("viewAll")}</Link>}
      {!compact && <p className="small muted">{t("source")}: aladhan.com</p>}
    </div>
  );
}
