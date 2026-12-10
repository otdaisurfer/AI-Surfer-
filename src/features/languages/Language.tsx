import { useEffect, useState } from "react";

export const languages = { en: "English", es: "Español", fr: "Français", "pt-BR": "Português (Brasil)", de: "Deutsch" } as const;
export type Language = keyof typeof languages;
export const campaignLinks = {
  "en": { wave: "/wave-check", episodes: "/episodes/?lang=en" },
  "es": { wave: "/wave-check?lang=es", episodes: "/episodes/?lang=es" },
  "fr": { wave: "/wave-check?lang=fr", episodes: "/episodes/?lang=fr" },
  "pt-BR": { wave: "/wave-check?lang=pt-BR", episodes: "/episodes/?lang=pt-BR" },
  "de": { wave: "/wave-check?lang=de", episodes: "/episodes/?lang=de" },
} satisfies Record<Language, { wave: string; episodes: string }>;

const key = "ai-surfer-language";

function valid(value: string | null): value is Language {
  return value !== null && Object.prototype.hasOwnProperty.call(languages, value);
}

export function useLanguage() {
  const [language, setLanguage] = useState<Language>(() => {
    if (typeof window === "undefined") return "en";
    const url = new URL(location.href).searchParams.get("lang");
    if (valid(url)) return url;
    try {
      const saved = localStorage.getItem(key);
      if (valid(saved)) return saved;
    } catch { /* Storage may be disabled. */ }
    return "en";
  });
  useEffect(() => {
    try { localStorage.setItem(key, language); } catch { /* Storage may be disabled. */ }
  }, [language]);

  function choose(value: Language) {
    setLanguage(value);
    const url = new URL(location.href);
    url.searchParams.set("lang", value);
    history.replaceState(history.state, "", url);
  }
  return { language, choose };
}

export function LanguagePicker({ language, choose }: ReturnType<typeof useLanguage>) {
  return <label style={{display:"inline-flex", alignItems:"center", gap:8, padding:"8px 12px", color:"#fff", background:"#07353c", borderRadius:12}}>
    <span aria-hidden="true">🌐</span>
    <select aria-label="Language / Idioma / Langue / Sprache" value={language} onChange={event => choose(event.target.value as Language)}
      style={{font:"inherit", minHeight:44, maxWidth:"100%", background:"#07353c", color:"#fff"}}>
      {Object.entries(languages).map(([code, label]) => <option key={code} value={code} lang={code}>{label}</option>)}
    </select>
  </label>;
}
