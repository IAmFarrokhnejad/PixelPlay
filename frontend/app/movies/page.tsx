"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import api, { apiError } from "@/api/axiosConfig";
import type { MovieData } from "@/api/types";
import { useAuth } from "@/components/AuthProvider";
import AccountShell from "@/components/AccountShell";
import Movie from "@/components/movie";
import styles from "@/components/Account.module.css";
export default function Movies() {
 const { user } = useAuth(); const [movies,setMovies]=useState<MovieData[]>([]); const [recommended,setRecommended]=useState<MovieData[]>([]); const [error,setError]=useState(""); const [recError,setRecError]=useState(""); const [loading,setLoading]=useState(true); const [query,setQuery]=useState(""); const [visible,setVisible]=useState(12); const sentinel=useRef<HTMLDivElement>(null); const [retry,setRetry]=useState(0);
 useEffect(() => { if (!user) return; let active=true; setLoading(true); setError(""); setRecError(""); Promise.allSettled([api.get<MovieData[] | null>("/movies"),api.get<MovieData[] | null>("/recommendedmovies")]).then(([catalog,recs]) => { if(!active)return; if(catalog.status==="fulfilled")setMovies(catalog.value.data || []);else setError(apiError(catalog.reason)); if(recs.status==="fulfilled")setRecommended(recs.value.data || []);else setRecError(apiError(recs.reason)); setLoading(false); }); return () => {active=false;}; },[user,retry]);
 const filtered=movies.filter(m=>`${m.title} ${m.imdb_id} ${m.genre?.map(g=>g.genre_name).join(" ")}`.toLowerCase().includes(query.toLowerCase()));
 useEffect(()=>{ const node=sentinel.current; if(!node || loading)return; const observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting)setVisible(n=>Math.min(n+12,filtered.length));},{rootMargin:"200px"}); observer.observe(node); return()=>observer.disconnect(); },[filtered.length,visible,loading]);
 return <AccountShell protectedPage><p className={styles.eyebrow}>THE GRAND EXPERIENCE</p><h1>Your cinema, {user?.first_name}.</h1><p>Something familiar. Something unexpected. Something just for you.</p>{user?.role==="ADMIN" && <Link href="/admin" className={styles.secondary}>Add a movie</Link>}
 {loading ? <p role="status">Finding your movies…</p> : <><h2>Picked for you</h2>{recError ? <p role="alert" className={styles.error}>{recError} <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p> : recommended.length ? <div className={styles.grid}>{recommended.map(m=><Movie key={m.imdb_id} movie={m} />)}</div> : <p className={styles.empty}>No recommendations yet. <Link href="/account">Choose your favorite genres</Link>, or explore the catalog below.</p>}
 <h2>Every genre lives here</h2><div className={styles.toolbar}><input type="search" aria-label="Search movies" placeholder="Search title, genre, or IMDb ID…" value={query} onChange={e=>{setQuery(e.target.value);setVisible(12);}} /></div>
 {error ? <p role="alert" className={styles.error}>{error} <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p> : filtered.length ? <><div className={styles.grid}>{filtered.slice(0,visible).map(m=><Movie key={m.imdb_id} movie={m} />)}</div><div className={styles.loadMore} ref={sentinel}>{visible<filtered.length ? <button className={styles.secondary} onClick={()=>setVisible(n=>n+12)}>Load more movies</button> : <p>You’ve reached the end of the collection.</p>}</div></> : <p className={styles.empty}>{query ? "No movies match your search." : "The cinema is getting ready. No movies have been added yet."}</p>}</>}
 </AccountShell>;
}
