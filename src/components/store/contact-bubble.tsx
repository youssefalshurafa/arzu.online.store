import { getSiteContent } from "@/lib/content/queries";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { ContactBubbleMenu } from "@/components/store/contact-bubble-menu";

/**
 * Messenger chat link for a Facebook page URL: facebook.com/<name> → m.me/<name>
 * (also profile.php?id=… and /pages/<name>/<id>). Null when the URL isn't a Facebook page.
 */
function messengerLink(facebookUrl: string): string | null {
  try {
    const url = new URL(facebookUrl);
    if (!/(^|\.)(facebook|fb)\.com$/i.test(url.hostname)) return null;
    const parts = url.pathname.split("/").filter(Boolean);
    const id = url.pathname === "/profile.php" ? url.searchParams.get("id") : parts[0] === "pages" ? parts.at(-1) : parts[0];
    return id && /^[\w.-]+$/.test(id) ? `https://m.me/${id}` : null;
  } catch {
    return null;
  }
}

/**
 * Floating "Contact us" button in the bottom corner of every store page. It offers WhatsApp
 * and Messenger, from the number and Facebook page in Site content → Footer & contact; with
 * only one of them set it opens that one directly, and with neither it isn't shown.
 */
export async function ContactBubble() {
  const locale = await getLocale();
  const [dict, content] = await Promise.all([getDictionary(locale), getSiteContent()]);
  const { whatsapp, facebook } = content.footer;
  // A Facebook link we can't turn into a chat link still opens the page, which has a Message button.
  const messenger = facebook ? (messengerLink(facebook) ?? facebook) : null;
  if (!whatsapp && !messenger) return null;
  return <ContactBubbleMenu whatsapp={whatsapp || null} messenger={messenger} text={dict.contactBubble} />;
}
