"use client";
import { useState } from "react";
import Link from "next/link";
import type { MovieData } from "@/api/types";
import styles from "./Account.module.css";
export function MoviePoster({ movie }: { movie: MovieData }) {
 const [failed, setFailed] = useState(false);
 const source = /^https?:\/\//i.test(movie.poster_path || "") ? movie.poster_path : "";
 return <div className={styles.poster}>{source && !failed ? <img src={source} alt={`${movie.title} poster`} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <span>Poster unavailable</span>}</div>;
}
export default function Movie({ movie }: { movie: MovieData }) {
 return <article className={styles.card}><Link href={`/movies/${encodeURIComponent(movie.imdb_id)}`}><MoviePoster movie={movie} /><h3>{movie.title}</h3></Link><p>{movie.genre?.map(g => g.genre_name).join(" · ")}</p><p>{movie.imdb_id}</p></article>;
}
