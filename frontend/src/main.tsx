import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { Account, Publish, type Session } from "./Account";
import { Comments } from "./Comments";

type Meditation = { id: number; title: string; verse: string; body: string; youtubeId?: string; createdAt: string };

const text = {
  fr: { title: "Un moment de calme avant la journée", intro: "Des méditations bibliques courtes, à lire ou à regarder.", loading: "Chargement…", error: "Impossible de charger. Actualise la page.", empty: "Aucune méditation pour le moment." },
  en: { title: "A quiet moment before the day", intro: "Short Bible meditations to read or watch.", loading: "Loading…", error: "Could not load. Refresh the page.", empty: "No meditations yet." },
};

function App() {
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const [items, setItems] = useState<Meditation[] | null>(null);
  const [failed, setFailed] = useState(false);
  const t = text[lang];
  const [session, setSession] = useState<Session | null>(() => {
    try { return JSON.parse(localStorage.getItem("session") ?? "null"); } catch { return null; }
  });
  const save = (s: Session | null) => { setSession(s); localStorage.setItem("session", JSON.stringify(s)); };
  const reload = () => fetch("/api/meditations")
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(setItems)
    .catch(() => setFailed(true));
  const remove = async (id: number) => {
    if (!window.confirm(lang === "fr" ? "Supprimer cette méditation ?" : "Delete this meditation?")) return;
    const r = await fetch(`/api/meditations/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${session?.token}` } });
    if (r.status === 401) save(null); else reload();
  };

  useEffect(() => { reload(); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  return (
    <>
      <header>
        <nav><strong>Aube</strong><button onClick={() => setLang(lang === "fr" ? "en" : "fr")}>{lang === "fr" ? "English" : "Français"}</button></nav>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </header>
      <main>
        <Account lang={lang} session={session} onChange={save} />
        {session?.role === "admin" && <Publish lang={lang} token={session.token} onDone={reload} onExpired={() => save(null)} />}
        {failed ? <p>{t.error}</p> : !items ? <p>{t.loading}</p> : !items.length ? <p>{t.empty}</p> :
          items.map(m => (
            <article key={m.id}>
              <aside>{m.verse}<time>{new Date(m.createdAt).toLocaleDateString(lang)}</time></aside>
              <div>
                <h2>{m.title}</h2>
                {session?.role === "admin" && <button onClick={() => remove(m.id)}>{lang === "fr" ? "Supprimer" : "Delete"}</button>}
                <p>{m.body}</p>
                {m.youtubeId && <iframe src={`https://www.youtube-nocookie.com/embed/${m.youtubeId}`} title={m.title} allowFullScreen />}
                <Comments id={m.id} lang={lang} session={session} onExpired={() => save(null)} />
              </div>
            </article>
          ))}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
