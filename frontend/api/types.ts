export type Genre = { genre_id: number; genre_name: string };
export type User = { user_id: string; first_name: string; last_name: string; email: string; role: "USER" | "ADMIN"; favorite_genres: Genre[] };
export type MovieData = { imdb_id: string; title: string; poster_path: string; youtube_id: string; genre: Genre[]; admin_review?: string; ranking?: { ranking_name: string; ranking_value: number } };
