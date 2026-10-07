"use client";
import { useEffect, useState } from "react";
import api, { apiError } from "@/api/axiosConfig";
import type { Genre } from "@/api/types";
import styles from "./Account.module.css";
export default function GenrePicker({ value, onChange }: { value: Genre[]; onChange: (genres: Genre[]) => void }) {
 const [genres, setGenres] = useState<Genre[]>([]); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
 const load = () => { setLoading(true); setError(""); api.get<Genre[] | null>("/genres").then(r => setGenres(r.data || [])).catch(e => setError(apiError(e))).finally(() => setLoading(false)); };
 useEffect(load, []);
 return <fieldset className={styles.genres}><legend>Your favorite genres</legend><p>Choose the stories you love to shape your recommendations.</p>{loading ? <p role="status">Loading genres…</p> : error ? <p role="alert">{error} <button type="button" onClick={load}>Retry</button></p> : genres.length === 0 ? <p>No genres are available yet.</p> : <div className={styles.chips}>{genres.map(g => <label key={g.genre_id}><input type="checkbox" checked={value.some(v => v.genre_id === g.genre_id)} onChange={e => onChange(e.target.checked ? [...value, g] : value.filter(v => v.genre_id !== g.genre_id))} />{g.genre_name}</label>)}</div>}</fieldset>;
}
