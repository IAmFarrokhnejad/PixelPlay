# PixelPlay

PixelPlay is a movie discovery app with a searchable catalog, personalized recommendations, and editorial reviews. Members choose favorite genres, browse movie details with embedded YouTube videos, and manage their accounts. Administrators add movies and use Groq to rank movies based on their editorial reviews.

The frontend uses Next.js App Router, React, and TypeScript. It sends requests to the same-origin `/api` prefix, which Next.js rewrites to the Go/Gin API. The API stores movies, genres, rankings, and accounts in MongoDB. Sessions use HttpOnly access and refresh cookies.

## Run locally

You need Go 1.27.1 or newer, Node.js with npm, and a reachable MongoDB instance. Use Node.js 22 (22.13 or later) or Node.js 24 for compatibility with the locked dependencies. A Groq API key is needed for editorial ranking.

1. Create `backend/PixelPlayServer/.env` with the following values. Replace both signing-key placeholders with separate, randomly generated secrets. If you use a remote MongoDB instance, substitute its connection URI.

   ```dotenv
   MONGODB_URI=mongodb://localhost:27017
   DATABASE_NAME=pixelplay
   SECRET_KEY=replace-with-a-random-access-signing-key
   SECRET_REFRESH_KEY=replace-with-a-different-random-refresh-signing-key
   ```

2. From the repository root, start the API.

   ```sh
   cd backend/PixelPlayServer
   go run .
   ```

3. In a second terminal, start the frontend from the repository root.

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). The API listens on port `8080`. Keep environment files and credentials out of version control.

### Additional configuration

| Variable | Location | Purpose |
| --- | --- | --- |
| `FRONTEND_ORIGIN` | Backend | Frontend origin allowed by CORS. Defaults to `http://localhost:3000`. Set this to the public frontend origin when deploying. |
| `ALLOWED_ORIGINS` | Backend | Comma-separated additional CORS origins. Defaults to `http://localhost:5173`. |
| `RECOMMENDED_MOVIE_LIMIT` | Backend | Maximum number of personalized recommendations. Set a positive integer. Defaults to `5`. |
| `GROQ_API_KEY` | Backend | Groq credential used to rank editorial reviews. |
| `BASE_PROMPT_TEMPLATE` | Backend | Prompt text for editorial ranking. Include the literal `{rankings}` placeholder. |
| `API_BASE_URL` | Frontend | Backend base URL for the Next.js rewrite. Defaults to `http://localhost:8080`. Set in `frontend/.env.local` and restart Next.js if the backend is hosted elsewhere. |

Use the localhost URL above for local development. When accessing the frontend through another hostname, a LAN address, or a deployment, use HTTPS so browsers can send the Secure session cookies.

### Populate a new database

The app reads its genre choices and ranking labels from MongoDB. In `mongosh` connected to your development database, add some genres before adding movies. The following example uses the database name from the local configuration above.

```javascript
use pixelplay
db.genres.insertMany([
  { genre_id: 1, genre_name: "Drama" },
  { genre_id: 2, genre_name: "Comedy" }
])
```

Register an account at `/register`. Public registration assigns the `USER` role. To bootstrap an administrator in your development database, find that account in the `users` collection and set its `role` field to `ADMIN`. Sign out and back in to get a new session with the updated role. Use `/admin` to add a movie with an IMDb ID, a poster URL, a YouTube video ID, and at least one genre.

Recommendations match the genres saved in the member’s account and order the results by ascending `ranking_value`.

### Enable editorial ranking

Add ranking labels to MongoDB in the same database. The example below adds three labels with the highest-ranked label first.

```javascript
db.rankings.insertMany([
  { ranking_name: "Highly Recommended", ranking_value: 1 },
  { ranking_name: "Recommended", ranking_value: 2 },
  { ranking_name: "Mixed", ranking_value: 3 }
])
```

Add your Groq key to `GROQ_API_KEY` and set a prompt template in the backend `.env`.

```dotenv
BASE_PROMPT_TEMPLATE="Classify the review using one of these labels: {rankings}. Return only the label as plain text. Review: "
```

The API uses Groq's `llama-3.1-8b-instant` model. It substitutes the comma-separated ranking names for `{rankings}` and appends the review text. The model response must consist of a single matching label. The API trims whitespace, matches the label case-insensitively, and looks up its numeric value in MongoDB. An unrecognized label causes the review save to fail. New movies start at `Unranked` with value `999` when added through the admin UI. This value is omitted from the prompt’s label list. Administrators submit reviews from the movie detail page.

## Development checks

| Directory | Command | Purpose |
| --- | --- | --- |
| `backend/PixelPlayServer` | `go test ./...` | Run backend tests. |
| `frontend` | `npm run lint` | Run ESLint. |
| `frontend` | `npm run build` | Build the production frontend. |
| `frontend` | `node scripts/test-account-flow.cjs` | Exercise the account and catalog API through the local frontend proxy with both services running and development genres seeded. The script creates and deletes a temporary account. |

See [frontend integration notes](frontend/INTEGRATION.md) for route and session details. The frontend includes an [MIT license](frontend/LICENSE).
