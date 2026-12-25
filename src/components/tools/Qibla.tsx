"use client";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { setPrefs, useLibrary } from "@/lib/library/store";
import { qiblaBearing } from "@/lib/qibla";
import { LocationPicker } from "./PrayerTimes";
import styles from "./Tools.module.css";

type Orientation = DeviceOrientationEvent & { webkitCompassHeading?: number };
type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };

export function Qibla() {
  const { t, n } = useLocale();
  const place = useLibrary((l) => l.prefs.place);
  const [listening, setListening] = useState(false);
  const [heading, setHeading] = useState<number | null>(null);
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    if (!listening) return;
    const onTurn = (event: Orientation) => {
      const value = event.webkitCompassHeading ?? (event.absolute && event.alpha !== null ? 360 - event.alpha : null);
      if (value !== null) setHeading(value);
    };
    const name = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    window.addEventListener(name, onTurn as EventListener);
    const timeout = setTimeout(() => setHeading((h) => { if (h === null) setUnsupported(true); return h; }), 3000);
    return () => { window.removeEventListener(name, onTurn as EventListener); clearTimeout(timeout); };
  }, [listening]);

  if (!place) return <div className="card stack"><p>{t("setLocation")}</p><LocationPicker /></div>;
  const bearing = qiblaBearing(place.lat, place.lon);

  const start = async () => {
    const api = window.DeviceOrientationEvent as OrientationCtor | undefined;
    if (!api) return setUnsupported(true);
    if (api.requestPermission && (await api.requestPermission().catch(() => "denied")) !== "granted") return setUnsupported(true);
    setListening(true);
  };

  return (
    <div className="card stack" style={{ justifyItems: "center", textAlign: "center" }}>
      <p>{place.label}</p>
      <div className={styles.compass} style={{ transform: `rotate(${-(heading ?? 0)}deg)` }} aria-hidden>
        <span className={styles.north}>N</span>
        <span className={styles.needle} style={{ transform: `rotate(${bearing}deg)` }}><b>🕋</b></span>
      </div>
      <p>{t("qiblaText")}: <strong style={{ fontSize: "1.5rem" }}>{n(Math.round(bearing))}°</strong></p>
      {!listening && <button className="btn" onClick={start}>{t("startCompass")}</button>}
      {unsupported && <p className="notice">{t("compassUnsupported")}</p>}
      <p className="small muted">{t("compassHint")}</p>
      <button className="btn ghost" onClick={() => setPrefs({ place: null })}>{t("clearPlace")}</button>
    </div>
  );
}
