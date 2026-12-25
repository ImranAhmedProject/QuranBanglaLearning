"use client";
import { updateProfile } from "firebase/auth";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { RECITERS } from "@/components/audio/AudioProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { loadProfile, saveProfile, type Profile } from "@/lib/firebase/account";
import type { MessageKey } from "@/lib/i18n/messages";

/** Shrinks a picture to a 256px square JPEG so it fits inside the profile document. */
async function toAvatar(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  canvas.getContext("2d")!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function EditForm({ surahs }: { surahs: { n: number; bn: string; name: string }[] }) {
  const { user } = useAuth();
  const { t, lang } = useLocale();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState<MessageKey | null>(null);

  useEffect(() => {
    if (!user) return;
    loadProfile(user.uid)
      .then((data) => setProfile({ ...data, name: data.name ?? user.displayName ?? "" }))
      .catch(() => { setProfile({ name: user.displayName ?? "" }); setMessage("genericAuthError"); });
  }, [user]);

  if (!user || !profile) return <p role="status">{t("loading")}</p>;
  const set = (patch: Profile) => { setProfile({ ...profile, ...patch }); setMessage(null); };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const { name = "", username = "", phone = "", district = "", birthDate = "", bio = "", favoriteSurah = "", favoriteQari = "", photoData = null } = profile;
    try {
      await saveProfile(user.uid, { name: name.trim(), username: username.trim(), phone, district, birthDate, bio, favoriteSurah, favoriteQari, photoData });
      await updateProfile(user, { displayName: name.trim() });
      setMessage("saved");
    } catch {
      setMessage("genericAuthError");
    }
  };
  const photo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) await toAvatar(file).then((photoData) => set({ photoData })).catch(() => setMessage("genericAuthError"));
  };
  const field = (key: "name" | "username" | "phone" | "district" | "birthDate", type = "text", max = 80) => (
    <label className="field">{t(key)}
      <input className="input" type={type} maxLength={max} required={key === "name"} value={profile[key] ?? ""} onChange={(e) => set({ [key]: e.target.value })} />
    </label>
  );

  return (
    <form className="card stack" onSubmit={submit}>
      <div className="row">
        {/* eslint-disable-next-line @next/next/no-img-element -- a local data: URL, nothing to optimise */}
        {profile.photoData && <img src={profile.photoData} alt="" width={96} height={96} style={{ borderRadius: "50%" }} />}
        <label className="field">{t("photo")}<input type="file" accept="image/*" onChange={photo} /></label>
        {profile.photoData && <button type="button" className="btn ghost" onClick={() => set({ photoData: null })}>{t("removePhoto")}</button>}
      </div>
      {field("name")}
      {field("username", "text", 30)}
      <label className="field">{t("email")}<input className="input" value={user.email ?? ""} disabled /></label>
      {field("phone", "tel", 20)}
      {field("district")}
      {field("birthDate", "date")}
      <label className="field">{t("favSurah")}
        <select className="select" value={profile.favoriteSurah ?? ""} onChange={(e) => set({ favoriteSurah: e.target.value })}>
          <option value="">{t("none")}</option>
          {surahs.map((s) => <option key={s.n} value={String(s.n)}>{lang === "bn" ? s.bn : s.name}</option>)}
        </select>
      </label>
      <label className="field">{t("favQari")}
        <select className="select" value={profile.favoriteQari ?? ""} onChange={(e) => set({ favoriteQari: e.target.value })}>
          <option value="">{t("none")}</option>
          {RECITERS.map((r) => <option key={r.id} value={r.id}>{lang === "bn" ? r.bn : r.name}</option>)}
        </select>
      </label>
      <label className="field">{t("bio")}<textarea className="textarea" maxLength={300} value={profile.bio ?? ""} onChange={(e) => set({ bio: e.target.value })} /></label>
      <button className="btn">{t("save")}</button>
      {message && <p className="notice" role="status">{t(message)}</p>}
    </form>
  );
}

export function EditProfile({ surahs }: { surahs: { n: number; bn: string; name: string }[] }) {
  const { t } = useLocale();
  return <><h1>{t("editProfile")}</h1><RequireAuth><EditForm surahs={surahs} /></RequireAuth></>;
}
