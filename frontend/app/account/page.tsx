"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api, { apiError } from "@/api/axiosConfig";
import type { Genre } from "@/api/types";
import { useAuth } from "@/components/AuthProvider";
import AccountShell from "@/components/AccountShell";
import GenrePicker from "@/components/GenrePicker";
import styles from "@/components/Account.module.css";
export default function Account() {
 const {user,setUser,reload}=useAuth();const router=useRouter(); const [genres,setGenres]=useState<Genre[]>([]);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");
 useEffect(()=>{setGenres(user?.favorite_genres || []);},[user]);
 async function logout(){setBusy(true);setError("");try{await api.post("/logout",{user_id:user?.user_id});setUser(null);router.replace("/");}catch(e){setError(apiError(e));}finally{setBusy(false);}}
 return <AccountShell protectedPage><section className={styles.formPanel}><p className={styles.eyebrow}>MAKE YOURSELF AT HOME</p><h1>My account</h1><p>{user?.first_name} {user?.last_name}<br />{user?.email}</p><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError("");setMessage("");try{await api.patch("/me/genres",{favorite_genres:genres});await reload();setMessage("Preferences saved. Your recommendations are ready.");}catch(e){setError(apiError(e));}finally{setBusy(false);}}}><GenrePicker value={genres} onChange={setGenres}/><button className={styles.primary} disabled={busy}>Save preferences</button></form>{message&&<p role="status">{message} <Link href="/movies">Explore movies</Link></p>}{error&&<p role="alert" className={styles.error}>{error}</p>}<div className={styles.toolbar}><button className={styles.secondary} disabled={busy} onClick={logout}>Log out</button><Link href="/account/delete" className={styles.danger}>Delete account</Link></div></section></AccountShell>;
}
