import { useState, type FormEvent } from "react";
import type { Session } from "./Account";

type Comment = { id: number; userId: number; body: string; createdAt: string };
const words = {
  fr: { show: "Voir les commentaires", none: "Aucun commentaire. Écris le premier.", label: "Ton commentaire", send: "Publier", del: "Supprimer", member: "Membre", login: "Connecte-toi en haut de la page pour commenter.", fail: "Action impossible. Réessaie dans un instant." },
  en: { show: "Show comments", none: "No comments yet. Write the first one.", label: "Your comment", send: "Post", del: "Delete", member: "Member", login: "Log in at the top of the page to comment.", fail: "Something went wrong. Try again shortly." },
};

export function Comments({ id, lang, session, onExpired }: { id: number; lang: "fr" | "en"; session: Session | null; onExpired: () => void }) {
  const t = words[lang];
  const [items, setItems] = useState<Comment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const me: number | null = session ? JSON.parse(atob(session.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).id : null;
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${session?.token}` };

  async function load() {
    const r = await fetch(`/api/meditations/${id}/comments`);
    if (r.ok) setItems(await r.json());
    setFailed(!r.ok);
  }
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = new FormData(form).get("body");
    const r = await fetch(`/api/meditations/${id}/comments`, { method: "POST", headers, body: JSON.stringify({ body }) });
    if (r.status === 401) return onExpired();
    setFailed(!r.ok);
    if (r.ok) { form.reset(); load(); }
  }
  async function remove(commentId: number) {
    const r = await fetch(`/api/comments/${commentId}`, { method: "DELETE", headers });
    if (r.status === 401) return onExpired();
    load();
  }

  if (!items) return <div><button onClick={load}>{t.show}</button>{failed && <p role="alert">{t.fail}</p>}</div>;
  return (
    <section>
      {!items.length && <p>{t.none}</p>}
      {items.map(c => (
        <div className="comment" key={c.id}>
          <small>{t.member} #{c.userId}, {new Date(c.createdAt).toLocaleDateString(lang)}</small>
          <p>{c.body}</p>
          {(c.userId === me || session?.role === "admin") && <button onClick={() => remove(c.id)}>{t.del}</button>}
        </div>
      ))}
      {session ? (
        <form onSubmit={send}>
          <label>{t.label}<textarea name="body" rows={3} maxLength={1000} required /></label>
          <div><button>{t.send}</button></div>
        </form>
      ) : <p>{t.login}</p>}
      {failed && <p role="alert">{t.fail}</p>}
    </section>
  );
}
