import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Splash } from "@/components/layout/Splash";
import { Providers } from "@/components/providers/Providers";
import { direction, isLocale, LOCALES } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/translate";
import { SITE_URL } from "@/lib/seo";
import "../globals.css";

export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Quran Bangla — কুরআন বাংলা", template: "%s | কুরআন বাংলা" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#0b2b22", viewportFit: "cover" };

// Applies the saved theme before first paint and shows the splash once per visit.
const boot = `try{var d=document.documentElement,p=(JSON.parse(localStorage.getItem('qb2:state')||'{}').prefs)||{};
if(p.theme&&p.theme!=='system')d.dataset.theme=p.theme;if(p.accent)d.style.setProperty('--accent',p.accent);
if(sessionStorage.getItem('qb-seen'))d.dataset.splash='off';sessionStorage.setItem('qb-seen','1')}catch(e){}`;

export default async function RootLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = translator(lang);
  return (
    <html lang={lang} dir={direction(lang)} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <Script id="boot" strategy="beforeInteractive">{boot}</Script>
        <noscript><style>{"#splash{display:none}"}</style></noscript>
        <Splash brand={t("brand")} tagline={t("tagline")} />
        <Providers lang={lang}>
          <a className="btn skip" href="#main">{t("skip")}</a>
          <Header />
          <main id="main">{children}</main>
          <Footer lang={lang} />
        </Providers>
      </body>
    </html>
  );
}
