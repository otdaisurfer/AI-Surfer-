const WHATSAPP_URL = "https://wa.me/18438704590";

export default function WhatsAppContactLink() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="ai-surfer-whatsapp"
      aria-label="Chat with Ocean Tide Drop AI SURFER on WhatsApp (opens a new tab)"
    >
      WhatsApp
    </a>
  );
}
