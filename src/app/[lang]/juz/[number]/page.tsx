import { divisionMetadata, DivisionView } from "@/components/quran/DivisionView";
import type { LangParams } from "@/lib/page";

export const generateStaticParams = () => Array.from({ length: 30 }, (_, i) => ({ number: String(i + 1) }));
export const generateMetadata = divisionMetadata("juz");

export default function Page({ params }: LangParams<{ number: string }>) {
  return <DivisionView kind="juz" params={params} />;
}
