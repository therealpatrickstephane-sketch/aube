import { useState, type FormEvent } from "react";

export type Session = { token: string; role: "user" | "admin" };
type Lang = "fr" | "en";

const words = {
  fr: { login: "Se connecter", register: "Créer un compte", logout: "Se déconnecter", email: "Adresse e-mail", password: "Mot de passe (8 caractères minimum)", connected: "Tu es connecté.", invalid: "Vérifie les champs saisis.", wrong: "E-mail ou mot de passe incorrect.", exists: "Ce compte existe déjà.", fail: "Action impossible. Réessaie plus tard.", title: "Titre", verse: "Référence biblique", body: "Méditation", url: "Lien YouTube (facultatif)", publish: "Publier", published: "Méditation publiée." },
  en: { login: "Log in", register: "Create account", logout: "Log out", email: "Email address", password: "Password (8 characters minimum)", connected: "You are logged in.", invalid: "Check the fields.", wrong: "Wrong email or password.", exists: "This account already exists.", fail: "Something went wrong. Try again later.", title: "Title", verse: "Bible reference", body: "Meditation", url: "YouTube link (optional)", publish: "Publish", published: "Meditation published." },
};

const post = (path: string, data: object, token?: string) => fetch(path, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
  body: JSON.stringify(data),
});

export function Account({ lang, session, onChange }: { lang: Lang; session: Session | null; onChange: (s: Session | null) => void }) {
  const t = words[lang];
  const [error, setError] = useState<"" | "invalid" | "wrong" | "exists" | "fail">("");
  if (session) return <p>{t.connected} <button onClick={() => onChange(null)}>{t.logout}</button></p>;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ?? "login";
    const r = await post(`/api/auth/${action}`, Object.fromEntries(new FormData(e.currentTarget)));
    if (r.ok) { setError(""); onChange(await r.json()); }
    else setError(r.status === 400 ? "invalid" : r.status === 401 ? "wrong" : r.status === 409 ? "exists" : "fail");
  }
  return (
    <form onSubmit={submit}>
      <label>{t.email}<input name="email" type="email" required /></label>
      <label>{t.password}<input name="password" type="password" minLength={8} maxLength={72} required /></label>
      <div><button value="login">{t.login}</button> <button value="register">{t.register}</button></div>
      {error && <p role="alert">{t[error]}</p>}
    </form>
  );
}

export function Publish({ lang, token, onDone, onExpired }: { lang: Lang; token: string; onDone: () => void; onExpired: () => void }) {
  const t = words[lang];
  const [status, setStatus] = useState<"" | "published" | "invalid" | "fail">("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const r = await post("/api/meditations", Object.fromEntries(new FormData(form)), token);
    if (r.status === 401) return onExpired();
    setStatus(r.ok ? "published" : r.status === 400 ? "invalid" : "fail");
    if (r.ok) { form.reset(); onDone(); }
  }
  return (
    <form onSubmit={submit}>
      <label>{t.title}<input name="title" maxLength={200} required /></label>
      <label>{t.verse}<input name="verse" maxLength={100} required /></label>
      <label>{t.body}<textarea name="body" rows={6} maxLength={10000} required /></label>
      <label>{t.url}<input name="url" type="url" /></label>
      <div><button>{t.publish}</button></div>
      {status && <p role="status">{t[status]}</p>}
    </form>
  );
}
