# hobbyshelf-site

Hobby Shelf web sitesi (`https://hobbyshelf.online`).

- `/` tanıtım sayfası.
- `/indir` App Store'a yönlendirir; sitedeki indirme bağlantıları buraya gider.
- `/u/kullanici_adi` profil paylaşma bağlantısı (`404.html`).

Profil sayfası
Yalnızca `@kullanici_adi` gösterir, profil verisi içermez. Apple evrensel bağlantı kimliği `.well-known/apple-app-site-association` içindedir .

## Yasal sayfalar
`/gizlilik/`, `/kvkk/`, `/kosullar/` uygulamadaki metinlerden üretilir (kaynak: HobbyShelf projesinde `src/legal/content.ts`, betik: `scripts/build-legal-pages.mjs`). Elle düzenlenmemeli; uygulamadaki metin değişince yeniden üretilip buraya kopyalanır.

## Eski alan adı
Uygulamanın eski sürümleri `link.matestudios.online` kullanır (repo: `kayit-link`). O site yayında kalmalı; sayfa değişiklikleri iki repoya da uygulanır.
