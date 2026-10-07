"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import api, { apiError } from "@/api/axiosConfig";
import type { Genre } from "@/api/types";
import { useAuth } from "@/components/AuthProvider";
import AccountShell from "@/components/AccountShell";
import GenrePicker from "@/components/GenrePicker";
import styles from "@/components/Account.module.css";
export default function Admin(){const {user}=useAuth();const router=useRouter();const [genres,setGenres]=useState<Genre[]>([]);const [error,setError]=useState("");const [busy,setBusy]=useState(false);return <AccountShell protectedPage>{user?.role!=="ADMIN"?<p>This page is for administrators.</p>:<section className={styles.formPanel}><p className={styles.eyebrow}>CURATE THE COLLECTION</p><h1>Add a movie</h1><form onSubmit={async e=>{e.preventDefault();setError("");if(!genres.length){setError("Choose at least one genre.");return;}const data=new FormData(e.currentTarget);setBusy(true);try{await api.post("/addmovie",{title:data.get("title"),imdb_id:data.get("imdb_id"),poster_path:data.get("poster_path"),youtube_id:data.get("youtube_id"),genre:genres,ranking:{ranking_name:"Unranked",ranking_value:999}});router.push(`/movies/${encodeURIComponent(String(data.get("imdb_id")))}`);}catch(e){setError(apiError(e));}finally{setBusy(false);}}}><label>Movie title<input name="title" required maxLength={240}/></label><label>IMDb ID<input name="imdb_id" placeholder="tt1234567" pattern="tt[0-9]+" required/></label><label>Poster image URL<input type="url" name="poster_path" required placeholder="https://…"/></label><label>YouTube video ID<input name="youtube_id" required pattern="[a-zA-Z0-9_-]{11}" minLength={11} maxLength={11}/></label><GenrePicker value={genres} onChange={setGenres}/>{error&&<p role="alert" className={styles.error}>{error}</p>}<button className={styles.primary} disabled={busy}>{busy?"Adding…":"Add movie"}</button></form></section>}</AccountShell>;}
