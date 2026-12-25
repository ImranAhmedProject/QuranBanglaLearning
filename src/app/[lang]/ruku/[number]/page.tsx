import { divisionMetadata, DivisionView } from "@/components/quran/DivisionView";
import type { LangParams } from "@/lib/page";

// Generated on first visit, then cached.
export const generateStaticParams = () => [];
export const generateMetadata = divisionMetadata("ruku");

export default function Page({ params }: LangParams<{ number: string }>) {
  return <DivisionView kind="ruku" params={params} />;
}
