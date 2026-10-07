# Running PixelPlay

1. Start the Go server from `backend/PixelPlayServer` with `go run .`. Its existing `.env` must contain `MONGODB_URI`, `DATABASE_NAME`, `SECRET_KEY`, and `SECRET_REFRESH_KEY`. AI editorial ranking also uses the existing Groq settings.
2. Run `npm run dev` from `frontend`, then open `http://localhost:3000`.
3. The frontend sends Axios requests to `/api`. Next.js proxies them to `http://localhost:8080`; set server-only `API_BASE_URL` to use another backend, then restart Next.js. Set backend `FRONTEND_ORIGIN` to the frontend origin in deployed environments. Production requires HTTPS for secure session cookies.

Authentication uses HttpOnly cookies, including automatic refresh after an expired access token. No tokens or profile data are persisted in browser storage. `/me` verifies the current database session. Public registration always creates a USER; existing ADMIN users can add movies and submit editorial reviews for AI ranking.

Routes: `/register` (`/signup` redirects here), `/login`, `/movies`, `/movies/[imdb_id]`, `/account`, `/account/delete`, and `/admin`.

Movies use the backend's actual `title`, `imdb_id`, `poster_path`, `youtube_id`, `genre`, `admin_review`, and `ranking` fields. `poster_path` is the image source, with a missing-image fallback. The backend has no separate `movie_image`, owned-movie collection, watchlist, or full-film streaming endpoint. Movie details embed the supplied YouTube video without claiming it is a full film. Recommendations are personalized; the catalog is shared. `/movies` returns the whole catalog; the UI progressively renders batches of 12 as the user scrolls, with a Load more fallback and local search.

Backend additions: `GET /me`, `PATCH /me/genres`, and password-confirmed `DELETE /me`. Integration fixes align cookie authentication, token loading/revocation, user context keys, and favorite genre storage (legacy `favourite_genres` is accepted for recommendations). Account deletion removes only the authenticated account, never the shared movie catalog.
