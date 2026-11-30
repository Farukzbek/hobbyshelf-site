# hobbyshelf-site

Profil paylaşma bağlantıları için statik site (`https://hobbyshelf.online/u/kullanici_adi`).
Yalnızca `@kullanici_adi` gösterir, profil verisi içermez. Apple evrensel bağlantı kimliği `.well-known/apple-app-site-association` içindedir .

## Yasal sayfalar
`/gizlilik/`, `/kvkk/`, `/kosullar/` uygulamadaki metinlerden üretilir (kaynak: HobbyShelf projesinde `src/legal/content.ts`, betik: `scripts/build-legal-pages.mjs`). Elle düzenlenmemeli; uygulamadaki metin değişince yeniden üretilip buraya kopyalanır.

## Eski alan adı
Uygulamanın eski sürümleri `link.matestudios.online` kullanır (repo: `kayit-link`). O site yayında kalmalı; sayfa değişiklikleri iki repoya da uygulanır.
