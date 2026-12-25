import { redirect } from "next/navigation";
import { pageContext, type LangParams } from "@/lib/page";

export default async function Page({ params }: LangParams<{ surah: string }>) {
  const { surah, href } = await pageContext(params);
  redirect(href(`/tafsir/${surah}/1`));
}
