import { InfoPage } from "@/components/info/InfoPage";
import { ContactForm } from "@/components/forms/ContactForm";
import { metadataFor, pageContext, type LangParams } from "@/lib/page";

export const generateMetadata = metadataFor("/contact", "contact", ["আমাদের সাথে যোগাযোগ করুন।", "Contact us.", "تواصل معنا."]);

export default async function Page({ params }: LangParams) {
  const { lang } = await pageContext(params);
  return <InfoPage lang={lang} id="contact" path="/contact" title="contact"><ContactForm /></InfoPage>;
}
