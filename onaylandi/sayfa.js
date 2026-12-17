// Supabase onay bağlantısı buraya #access_token=… (başarılı) ya da #error=…&error_code=otp_expired (süresi dolmuş/kullanılmış)
// ekleyerek döner. Adresteki bilgiler yalnızca hangi mesajın gösterileceğini seçmek için okunur, sonra adres çubuğundan ve
// tarayıcı geçmişinden silinir; hiçbir yere gönderilmez.
(function () {
  var hash = window.location.hash.replace(/^#/, '');
  var params = new URLSearchParams(hash);
  if (hash) history.replaceState(null, '', window.location.pathname);

  var state = params.get('error') || params.get('error_code') ? 'bad' : params.get('access_token') || params.get('type') ? 'ok' : 'none';
  document.getElementById(state).hidden = false;

  if (state === 'ok') {
    // Telefonda "Uygulamaya dön" düğmesi, bilgisayarda "pencereyi kapatabilirsin" notu.
    var mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    document.getElementById(mobile ? 'open' : 'desk').hidden = false;
  }
})();
