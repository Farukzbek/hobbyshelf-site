const sb = supabase.createClient('https://szrmabioqkebukbtcfld.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN6cm1hYmlvcWtlYnVrYnRjZmxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk4MDA5NjUsImV4cCI6MjEwNTM3Njk2NX0.JrQIVd3RzNh4epN6c53wkKU5YtiShur4OzUDaKAsjdA',
  { auth: { persistSession: false, autoRefreshToken: false } });
const $ = (id) => document.getElementById(id);
const say = (el, text, kind) => { el.textContent = text; el.className = 'msg ' + (kind || ''); };
const tr = (m) => {
  m = (m || '').toLowerCase();
  if (m.includes('expired') || m.includes('invalid')) return 'Kod hatalı ya da süresi dolmuş. Yeni kod isteyebilirsin.';
  if (m.includes('rate') || m.includes('seconds')) return 'Çok sık denedin, biraz bekleyip tekrar dene.';
  if (m.includes('same') || m.includes('different')) return 'Yeni şifre eskisinden farklı olmalı.';
  if (m.includes('weak') || m.includes('least')) return 'Şifre çok zayıf; en az 8 karakter kullan.';
  return 'Bir sorun oluştu, tekrar dene.';
};
let email = '';
$('f1').addEventListener('submit', async (e) => {
  e.preventDefault();
  email = $('email').value.trim();
  $('b1').disabled = true; say($('m1'), '');
  const { error } = await sb.auth.resetPasswordForEmail(email);
  $('b1').disabled = false;
  if (error) return say($('m1'), tr(error.message), 'err');
  $('f1').hidden = true; $('f2').hidden = false; $('code').focus();
  say($('m2'), 'Bu adrese kayıtlı bir hesap varsa kodu e-postana gönderdik.', '');
});
$('back').addEventListener('click', () => { $('f2').hidden = true; $('f1').hidden = false; $('code').value = ''; $('pw').value = ''; $('pw2').value = ''; say($('m2'), ''); });
document.querySelectorAll('.eye').forEach((b) => b.addEventListener('click', () => {
  const inp = b.parentNode.querySelector('input'), show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  b.setAttribute('aria-pressed', String(show)); b.setAttribute('aria-label', show ? 'Şifreyi gizle' : 'Şifreyi göster');
}));
$('pw2').addEventListener('input', () => { if ($('m2').classList.contains('err')) say($('m2'), ''); });
$('f2').addEventListener('submit', async (e) => {
  e.preventDefault();
  if ($('pw').value !== $('pw2').value) { say($('m2'), 'Şifreler aynı değil. İkisine de aynı şifreyi yaz.', 'err'); $('pw2').focus(); return; }
  $('b2').disabled = true; say($('m2'), '');
  const v = await sb.auth.verifyOtp({ email, token: $('code').value.trim(), type: 'recovery' });
  if (v.error) { $('b2').disabled = false; return say($('m2'), tr(v.error.message), 'err'); }
  const u = await sb.auth.updateUser({ password: $('pw').value });
  await sb.auth.signOut({ scope: 'local' });
  $('b2').disabled = false;
  if (u.error) return say($('m2'), tr(u.error.message) + ' (Kod kullanıldı; yeni kod iste.)', 'err');
  $('f2').hidden = true; $('done').hidden = false;
});
