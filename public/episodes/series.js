import { episodes } from "./catalog.js";

const codes = ["en","es","fr","pt-BR","de"];
const destinations = {
  "en": { home: "/?lang=en", wave: "/wave-check?lang=en" },
  "es": { home: "/?lang=es", wave: "/wave-check?lang=es" },
  "fr": { home: "/?lang=fr", wave: "/wave-check?lang=fr" },
  "pt-BR": { home: "/?lang=pt-BR", wave: "/wave-check?lang=pt-BR" },
  "de": { home: "/?lang=de", wave: "/wave-check?lang=de" },
};
const labels = [
  ["Episodes","Episode","Free AI Wave Check","English edition"],
  ["Episodios","Episodio","AI Wave Check gratuito","Vídeo en inglés"],
  ["Épisodes","Épisode","AI Wave Check gratuit","Vidéo en anglais"],
  ["Episódios","Episódio","AI Wave Check grátis","Vídeo em inglês"],
  ["Folgen","Folge","Kostenloser AI Wave Check","Video auf Englisch"]
];
const refreshedMedia = new Set(["ocean-tide-drop","lead-leaks","offer-ladder","busy-shop","business-owner","day-15","black-friday"]);
const el = id => document.getElementById(id);
const picker = el("language");
const player = el("player");
const url = new URL(location.href);
let stored;
try { stored = localStorage.getItem("ai-surfer-language"); } catch {}
picker.value = [url.searchParams.get("lang"),stored,"en"].find(code => codes.includes(code));

function render() {
  const lang = codes.find(code => code === picker.value) ?? "en";
  const i = codes.indexOf(lang);
  const active = episodes.find(ep => "#"+ep.slug === location.hash) ?? episodes.at(-1);
  const sequence = ep => labels[i][1]+" "+(episodes.indexOf(ep)+1);
  document.documentElement.lang = lang;
  document.title = active.title[i]+" | AI SURFER";
  el("home").href = destinations[lang].home;
  el("series").textContent = labels[i][0];
  el("title").textContent = active.title[i];
  el("number").textContent = sequence(active);
  el("edition").textContent = active.video[lang] ? "" : labels[i][3];
  el("wave").textContent = labels[i][2]+" →";
  el("wave").href = destinations[lang].wave;
  player.poster = active.poster;
  player.setAttribute("aria-label", active.title[i]);
  const src = active.video[lang] ?? active.video.en;
  player.src = refreshedMedia.has(active.slug) ? src+"?v=20261219" : src;
  player.replaceChildren();
  if (active.slug === "winter-wave" && lang === "en") {
    const track = document.createElement("track");
    Object.assign(track,{kind:"captions",srclang:"en",label:"English",src:"/christmas/Winter-Wave-Captions.vtt"});
    player.append(track);
  }
  const list = el("list");
  list.setAttribute("aria-label",labels[i][0]);
  list.replaceChildren(...[...episodes].reverse().map(ep => {
    const link = document.createElement("a");
    link.href = "#"+ep.slug;
    if (ep === active) link.setAttribute("aria-current","true");
    const poster = document.createElement("img");
    Object.assign(poster,{src:ep.poster,alt:"",loading:"lazy"});
    const text = document.createElement("span");
    const small = document.createElement("small");
    small.textContent = sequence(ep);
    text.append(small, ep.title[i]);
    link.append(poster,text);
    return link;
  }));
}
picker.addEventListener("change", () => {
  try { localStorage.setItem("ai-surfer-language",picker.value); } catch {}
  const current = new URL(location.href);
  current.searchParams.set("lang",picker.value);
  history.replaceState(history.state,"",current);
  render();
});
window.addEventListener("hashchange", () => { render(); player.scrollIntoView({block:"start"}); });
render();
