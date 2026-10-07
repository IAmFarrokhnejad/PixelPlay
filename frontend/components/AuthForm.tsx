"use client";
import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api, { apiError } from "@/api/axiosConfig";
import type { Genre, User } from "@/api/types";
import { useAuth } from "./AuthProvider";
import AccountShell from "./AccountShell";
import GenrePicker from "./GenrePicker";
import styles from "./Account.module.css";
export default function AuthForm({ register = false }: { register?: boolean }) {
 const [genres, setGenres] = useState<Genre[]>([]); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [created, setCreated] = useState(false);
 const { setUser } = useAuth(); const router = useRouter();
 async function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); setError(""); const data = new FormData(event.currentTarget); const email = String(data.get("email")).trim(); const password = String(data.get("password"));
  if (register && !created && password !== data.get("confirm")) { setError("Passwords do not match."); return; }
  if (register && new TextEncoder().encode(password).length > 72) { setError("Please use a shorter password (maximum 72 bytes)."); return; }
  setBusy(true);
  try {
   if (register && !created) { await api.post("/register", { first_name:String(data.get("first_name")).trim(), last_name:String(data.get("last_name")).trim(), email, password, role:"USER", favorite_genres:genres }); setCreated(true); }
   const response = await api.post<User>("/login", { email, password }); setUser(response.data); router.replace("/movies");
  } catch(e) { setError(apiError(e)); } finally { setBusy(false); }
 }
 return <AccountShell><section className={styles.formPanel}><p className={styles.eyebrow}>YOUR PERSONAL CINEMA</p><h1>{register ? "Your next chapter starts here." : "Welcome back."}</h1><p>{register ? "Create your free account and find your next favorite." : "The stories you love are waiting for you."}</p><form onSubmit={submit}>
 {register && <div className={styles.twoColumns}><label>First name<input name="first_name" autoComplete="given-name" required minLength={2} maxLength={100} /></label><label>Last name<input name="last_name" autoComplete="family-name" required minLength={2} maxLength={100} /></label></div>}
 <label>Email<input name="email" type="email" autoComplete="email" required /></label>
 <label>Password<input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 7 : undefined} maxLength={register ? 72 : undefined} /></label>
 {register && <><p className={styles.hint}>Use at least 7 characters (maximum 72 bytes).</p><label>Confirm password<input name="confirm" type="password" autoComplete="new-password" required /></label><GenrePicker value={genres} onChange={setGenres} /></>}
 {created && <p role="status">Your account is created. If sign-in failed, try again below.</p>}{error && <p role="alert" className={styles.error}>{error}</p>}
 <button className={styles.primary} disabled={busy}>{busy ? "Please wait…" : register && !created ? "Create account ↗" : "Log in ↗"}</button>
 </form><p>{register ? "Already have an account?" : "New to PixelPlay?"} <Link href={register ? "/login" : "/register"}>{register ? "Log in" : "Sign up free"}</Link></p></section></AccountShell>;
}
