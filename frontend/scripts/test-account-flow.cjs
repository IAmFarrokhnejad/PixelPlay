// Creates only a unique temporary account, then deletes that same account.
const axios = require('axios');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const cookies = new Map();
const client = axios.create({ baseURL: 'http://localhost:3000/api', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3000' }, validateStatus: () => true });
client.interceptors.request.use(config => { config.headers.Cookie = [...cookies].map(([k,v]) => `${k}=${v}`).join('; '); return config; });
client.interceptors.response.use(response => { for (const cookie of response.headers['set-cookie'] || []) { const pair = cookie.split(';')[0]; const index = pair.indexOf('='); cookies.set(pair.slice(0,index), pair.slice(index+1)); } return response; });
const credentials = { email: `pixelplay-check-${randomUUID()}@example.test`, password: randomUUID() };
let created = false;
(async () => {
 try {
  assert.equal((await client.get('/me')).status,401);
  const genres = (await client.get('/genres')).data;
  assert.ok(Array.isArray(genres));
  const selected = genres.slice(0,2);
  assert.equal((await client.post('/register',{...credentials, first_name:'Integration',last_name:'Test',role:'ADMIN',favorite_genres:selected})).status,201); created=true;
  const login = await client.post('/login',credentials); assert.equal(login.status,200); assert.equal(login.data.role,'USER');
  assert.equal((await client.get('/me')).status,200);
  assert.equal((await client.patch('/me/genres',{favorite_genres:selected})).status,200);
  const movies = await client.get('/movies'); assert.equal(movies.status,200); assert.ok(Array.isArray(movies.data));
  const recommendations = await client.get('/recommendedmovies'); assert.equal(recommendations.status,200);
  if(movies.data.length) assert.equal((await client.get(`/movie/${encodeURIComponent(movies.data[0].imdb_id)}`)).status,200);
  assert.equal((await client.post('/addmovie',{})).status,403);
  assert.equal((await client.post('/refresh',{})).status,200);
  assert.equal((await client.get('/me')).status,200);
  assert.equal((await client.delete('/me',{data:{password:'incorrect-password'}})).status,403);
  const oldCookies = new Map(cookies);
  assert.equal((await client.post('/logout',{user_id:login.data.user_id})).status,200);
  cookies.clear(); for(const [key,value] of oldCookies) cookies.set(key,value);
  assert.equal((await client.get('/me')).status,401);
  assert.equal((await client.post('/refresh',{})).status,401);
  assert.equal((await client.post('/login',credentials)).status,200);
  const deletedCookies = new Map(cookies);
  assert.equal((await client.delete('/me',{data:{password:credentials.password}})).status,200); created=false;
  cookies.clear(); for(const [key,value] of deletedCookies) cookies.set(key,value);
  assert.equal((await client.get('/me')).status,401);
  assert.equal((await client.post('/refresh',{})).status,401);
  assert.equal((await client.post('/login',credentials)).status,401);
  console.log(`PASS: registration, role protection, login, profile, preferences, ${movies.data.length} catalog movies, recommendations, details, refresh, logout revocation, password-confirmed deletion, and deleted-session rejection.`);
 } finally {
  if(created) { await client.post('/login',credentials); const cleanup=await client.delete('/me',{data:{password:credentials.password}}); if(cleanup.status!==200) throw new Error('Temporary account cleanup failed'); }
 }
})().catch(error => { console.error(error.message); process.exitCode=1; });
