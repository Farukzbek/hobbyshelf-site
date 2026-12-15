const SB = 'https://szrmabioqkebukbtcfld.supabase.co', ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN6cm1hYmlvcWtlYnVrYnRjZmxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk4MDA5NjUsImV4cCI6MjEwNTM3Njk2NX0.JrQIVd3RzNh4epN6c53wkKU5YtiShur4OzUDaKAsjdA';
const sb = supabase.createClient(SB, ANON, { auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true } });
const $ = (id) => document.getElementById(id);
const local = /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)$/.test(location.hostname);
const say = (text, kind) => { $('m').textContent = text; $('m').className = 'msg ' + (kind || ''); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const n0 = (n) => Number(n || 0).toLocaleString('tr-TR');
const d1 = (n) => n.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const day = (s) => s ? new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
const CAT = { movie: 'Film', series: 'Dizi', anime: 'Anime', manga: 'Manga', book: 'Kitap', game: 'Oyun', song: 'Şarkı', album: 'Albüm', place: 'Mekân' };
const COL = ['var(--g)', 'var(--o)', 'var(--y)'];

document.querySelectorAll('.eye').forEach((b) => b.addEventListener('click', () => {
  const inp = b.parentNode.querySelector('input'), show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  b.setAttribute('aria-pressed', String(show)); b.setAttribute('aria-label', show ? 'Şifreyi gizle' : 'Şifreyi göster');
}));

$('f').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('b').disabled = true; say('');
  let res, out = {};
  try {
    res = await fetch(SB + '/functions/v1/login-with-username', { method: 'POST', headers: { 'content-type': 'application/json', apikey: ANON, authorization: 'Bearer ' + ANON }, body: JSON.stringify({ identifier: $('id').value.trim(), password: $('pw').value }) });
    out = await res.json().catch(() => ({}));
  } catch { $('b').disabled = false; return say('Bağlantı kurulamadı, tekrar dene.', 'err'); }
  if (out.access_token) {
    const { error } = await sb.auth.setSession({ access_token: out.access_token, refresh_token: out.refresh_token });
    $('pw').value = '';
    $('b').disabled = false;
    if (error) return say('Giriş yapılamadı, tekrar dene.', 'err');
    return show();
  }
  $('b').disabled = false;
  if (out.error === 'rate_limited') return say('Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.', 'err');
  if (out.error === 'banned') return say('Bu hesap askıya alınmış.' + (out.reason ? ' Sebep: ' + out.reason : ''), 'err');
  if (out.error === 'email_not_confirmed') return say('E-posta adresin henüz doğrulanmamış. Uygulamadan doğrulayabilirsin.', 'err');
  say('Kullanıcı adı, e-posta ya da şifre hatalı.', 'err');
});

const PNAME = { apple: 'Apple', google: 'Google' };
document.querySelectorAll('.social button').forEach((b) => b.addEventListener('click', async () => {
  say('');
  sessionStorage.setItem('hs_oauth', b.dataset.p);
  const { error } = await sb.auth.signInWithOAuth({ provider: b.dataset.p, options: { redirectTo: location.origin + '/hesap/' } });
  if (error) { sessionStorage.removeItem('hs_oauth'); say(PNAME[b.dataset.p] + ' ile giriş başlatılamadı.', 'err'); }
}));

// Apple/Google ile girişte hesap yoksa Supabase yeni hesap açar. Web'den hesap açılmasın: az önce açılmış, boş bir hesapsa silinir.
async function rejectNewSocial(provider) {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return false;
  const fresh = Math.abs(Date.parse(user.last_sign_in_at || 0) - Date.parse(user.created_at || 0)) < 20000;
  if (!fresh) return false;
  const prof = await sb.from('profiles').select('username').eq('id', user.id).maybeSingle();
  const auto = prof.data && /^user[0-9a-f]{8}$/.test(prof.data.username || '');
  const { count } = await sb.from('entries').select('*', { count: 'exact', head: true }).eq('user_id', user.id);
  if (!auto || count) return false;
  await sb.rpc('delete_my_account');
  await sb.auth.signOut({ scope: 'local' });
  say('Bu ' + (PNAME[provider] || '') + ' hesabıyla açılmış bir Hobby Shelf hesabı yok. Önce uygulamayı indirip hesap oluştur.', 'err');
  return true;
}

async function countOf(table, col, uid) {
  const { count, error } = await sb.from(table).select('*', { count: 'exact', head: true }).eq(col, uid);
  return error ? null : count;
}

async function load() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const uid = user.id;
  const prof = await sb.from('profiles').select('username, display_name, photo_url, created_at, is_private').eq('id', uid).maybeSingle();
  const entries = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('entries').select('rating, status, created_at, review, items(category)').eq('user_id', uid).order('created_at').range(from, from + 999);
    if (error) throw error;
    entries.push(...data);
    if (data.length < 1000) break;
  }
  const favQ = sb.from('profile_showcase_items').select('*', { count: 'exact', head: true }).eq('profile_id', uid).eq('vitrin_key', 'personal_favorites').then((r) => (r.error ? null : r.count));
  const [followers, following, comments, lists, favorites] = await Promise.all([
    countOf('follows', 'followee_id', uid), countOf('follows', 'follower_id', uid), countOf('entry_comments', 'user_id', uid), countOf('lists', 'owner_id', uid), favQ]);
  return { email: user.email, created: user.created_at || (prof.data && prof.data.created_at), profile: prof.data || {}, entries, followers, following, comments, lists, favorites };
}

function demo() {
  const cats = ['movie', 'movie', 'series', 'anime', 'game', 'book', 'album', 'movie', 'series', 'place'], st = ['done', 'done', 'done', 'in_progress', 'dropped', 'planned'];
  const entries = Array.from({ length: 214 }, (_, i) => ({ rating: i % 7 === 0 ? null : 3 + (i * 7) % 8, status: st[i % 6], created_at: new Date(Date.parse('2026-01-14') + i * 1.2e8).toISOString(), is_favorite: i % 19 === 0, review: i % 4 === 0 ? 'x' : null, items: { category: cats[i % 10] } }));
  return { email: 'ornek@hobbyshelf.online', created: '2026-01-14T10:00:00Z', profile: { username: 'ornek', display_name: 'Ece', photo_url: null, is_private: false }, entries, followers: 48, following: 61, comments: 37, lists: 5, favorites: 12 };
}

function render(d) {
  const root = $('acct'); root.textContent = '';
  const p = d.profile, name = p.display_name || p.username || '';
  const E = d.entries, rated = E.filter((e) => e.rating), sum = rated.reduce((a, e) => a + e.rating, 0);
  const avg = rated.length ? sum / rated.length / 2 : 0;

  const who = el('div', 'who');
  const pp = el('div', 'pp');
  if (typeof p.photo_url === 'string' && /^https:\/\//.test(p.photo_url)) { const i = el('img'); i.src = p.photo_url; i.alt = ''; pp.append(i); } else pp.textContent = (name.trim().charAt(0) || '?').toLocaleUpperCase('tr');
  const names = el('div', 'names'); names.append(el('b', '', name));
  const sub = el('small', '', p.username ? '@' + p.username : ''); if (p.is_private) sub.append(el('span', 'chip', 'Gizli hesap'));
  names.append(sub);
  const out = el('button', 'out', 'Çıkış yap'); out.type = 'button';
  out.addEventListener('click', async () => { await sb.auth.signOut({ scope: 'local' }); root.hidden = true; root.textContent = ''; $('main').classList.remove('wide'); $('login').hidden = false; say(''); });
  who.append(pp, names, out); root.append(who);

  const big = el('div', 'big');
  [[n0(E.length), 'Kayıt'], [rated.length ? d1(avg) : '—', 'Ortalama puan'], [d.followers == null ? '—' : n0(d.followers), 'Takipçi'], [d.following == null ? '—' : n0(d.following), 'Takip']].forEach(([v, l], i) => {
    const c = el('div'); c.append(el('b', '', v), el('small', '', l)); const pill = el('i'); pill.style.background = COL[i % 3]; c.append(pill); big.append(c);
  });
  root.append(big);

  const box = (title, c) => { const s = el('section', 'box'); s.style.setProperty('--c', c); s.append(el('h2', '', title)); return s; };
  const rows = (pairs) => { const r = el('div', 'rows'); pairs.forEach(([k, v]) => { const x = el('div'); x.append(el('span', '', k), el('b', '', v)); r.append(x); }); return r; };

  const days = d.created ? Math.max(0, Math.floor((Date.now() - Date.parse(d.created)) / 864e5)) : null;
  const year = new Date().getFullYear();
  const a = box('Hesabın', 'var(--g)');
  a.append(rows([
    ['Katılma tarihi', day(d.created)],
    ['Hobby Shelf’te', days == null ? '—' : n0(days) + ' gün'],
    ['E-posta', d.email || '—'],
    ['İlk kayıt', E.length ? day(E[0].created_at) : '—'],
    ['Son kayıt', E.length ? day(E[E.length - 1].created_at) : '—'],
    [year + ' yılında eklenen', n0(E.filter((e) => new Date(e.created_at).getFullYear() === year).length)]]));

  const r = box('Puanların', 'var(--y)');
  if (rated.length) {
    const av = el('div', 'avg'); const st5 = el('span', 'stars', '★★★★★'); const fill = el('i', '', '★★★★★'); fill.style.width = (Math.round(avg * 10) / 10 / 5 * 100) + '%'; st5.append(fill); st5.setAttribute('aria-label', d1(avg) + ' / 5');
    av.append(el('b', '', d1(avg)), st5, el('span', '', n0(rated.length) + ' puan')); r.append(av);
    const buckets = Array(10).fill(0); rated.forEach((e) => { buckets[e.rating - 1]++; });
    const mx = Math.max(...buckets), h = el('div', 'hist'), lab = el('div', 'hlab');
    buckets.forEach((c, i) => { const col = el('div'); const bar = el('i'); bar.style.height = (mx ? (c / mx) * 82 : 0) + '%'; const em = el('em', '', c ? n0(c) : ''); col.title = ((i + 1) / 2).toLocaleString('tr-TR') + ' yıldız: ' + c; col.append(em, bar); h.append(col); lab.append(el('span', '', (i % 2) ? String((i + 1) / 2) : '')); });
    r.append(h, lab);
  } else r.append(el('p', 'empty', 'Henüz puan vermedin.'));

  const two = el('div', 'two'); two.append(a, r); root.append(two);

  const by = {}; E.forEach((e) => { const k = (e.items && e.items.category) || 'other'; (by[k] = by[k] || { n: 0, s: 0, r: 0 }).n++; if (e.rating) { by[k].s += e.rating; by[k].r++; } });
  const c = box('Kategoriler', 'var(--o)');
  const keys = Object.keys(by).sort((x, y) => by[y].n - by[x].n);
  if (keys.length) {
    const cats = el('div', 'cats'), mx = by[keys[0]].n;
    keys.forEach((k, i) => { const row = el('div', 'cat'); const bar = el('div', 'bar'); const f = el('i'); f.style.width = (by[k].n / mx * 100) + '%'; f.style.background = COL[i % 3]; bar.append(f);
      row.append(el('span', '', CAT[k] || 'Diğer'), bar, el('b', '', n0(by[k].n)), el('span', '', by[k].r ? '★ ' + d1(by[k].s / by[k].r / 2) : '—')); row.firstChild.style.textAlign = 'left'; row.firstChild.style.color = 'var(--text)'; cats.append(row); });
    c.append(cats);
  } else c.append(el('p', 'empty', 'Henüz kayıt eklemedin.'));
  root.append(c);

  const cnt = (s) => n0(E.filter((e) => e.status === s).length);
  const s = box('Durumlar', 'var(--g)'); const st = el('div', 'st');
  [[cnt('done'), 'Tamamlanan'], [cnt('in_progress'), 'Devam eden'], [cnt('dropped'), 'Bırakılan'], [cnt('planned'), 'Listede bekleyen']].forEach(([v, l]) => { const x = el('div'); x.append(el('b', '', v), el('small', '', l)); st.append(x); });
  s.append(st); root.append(s);

  const o = box('Diğer', 'var(--o)');
  o.append(rows([
    ['Yorumlu kayıt', n0(E.filter((e) => e.review).length)],
    ['Favorilerim vitrini', d.favorites == null ? '—' : n0(d.favorites)],
    ['Kayıtlara yazdığın yorumlar', d.comments == null ? '—' : n0(d.comments)],
    ['Listeler', d.lists == null ? '—' : n0(d.lists)]]));
  root.append(o);
}

/* Yükleme: üç renkli tek çizgi önce "Hobby", sonra "Shelf" çerçevesinde dolaşır */
let snakeOn = false;
function snake() {
  if (snakeOn) return;
  snakeOn = true;
  const box = $('loading'), els = [...box.querySelectorAll('.snake')];
  const L = [els[0].getTotalLength(), els[3].getTotalLength()], S = [0, L[0]], T = L[0] + L[1], seg = T * 0.08;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place = (head) => {
    els.forEach((el, i) => {
      const w = i < 3 ? 0 : 1, k = 2 - (i % 3);
      let a = head - (k + 1) * seg, b = head - k * seg, hit = null;
      for (const sh of [0, T, -T]) {
        const x = Math.max(a + sh, S[w]), y = Math.min(b + sh, S[w] + L[w]);
        if (y > x) { hit = [x, y]; break; }
      }
      if (hit) { el.style.strokeDasharray = `${hit[1] - hit[0]} ${L[w] * 2}`; el.style.strokeDashoffset = `${-(hit[0] - S[w])}`; }
      else el.style.strokeDasharray = `0 ${L[w] * 2}`;
    });
  };
  if (still) { place(seg * 3); snakeOn = false; return; }
  let t0 = null;
  const step = (t) => {
    if (box.hidden) { snakeOn = false; return; }
    if (t0 === null) t0 = t;
    place(((t - t0) / 3200 * T) % T);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

async function show(data) {
  $('login').hidden = true; $('loading').hidden = false; snake();
  const shownAt = performance.now();
  try { const d = data || await load(); if (!data) await new Promise((r) => setTimeout(r, Math.max(0, 1400 - (performance.now() - shownAt)))); if (!d) { $('loading').hidden = true; $('login').hidden = false; return; } $('main').classList.add('wide'); render(d); $('acct').hidden = false; }
  catch { $('login').hidden = false; say('Bilgiler yüklenemedi, tekrar dene.', 'err'); }
  $('loading').hidden = true;
}

(async () => {
  if (local && /[?&]demo\b/.test(location.search)) return show(demo());
  const hash = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search);
  const oauthErr = hash.get('error_description') || q.get('error_description');
  const provider = sessionStorage.getItem('hs_oauth'); sessionStorage.removeItem('hs_oauth');
  const { data } = await sb.auth.getSession();
  if (location.hash || location.search) history.replaceState(null, '', location.pathname);
  if (oauthErr) return say((PNAME[provider] || '') + ' ile giriş yapılamadı.' + (/banned/i.test(oauthErr) ? ' Bu hesap askıya alınmış.' : ''), 'err');
  if (!data.session) return;
  if (provider && await rejectNewSocial(provider)) return;
  show();
})();
