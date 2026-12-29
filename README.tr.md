# UmitVideoStudio

Kodla YouTube Shorts ve uzun video yap: şarkı, dans, 3B koşu ve anlatımlı hikâye. Her şey kendi bilgisayarında çalışır; istersen Claude Code gibi bir yapay zekâ yardımcısıyla birlikte çalışırsın.

[English](README.md)

> **Erken sürüm.** Aşağıdaki şablonlar ve araçlar bugün çalışıyor. Hiç bilmeyen birini fikirden yayına kadar adım adım götürecek bölüm yazılıyor; [yol haritasına](docs/roadmap.md) bak.

## İlk filmin

[Node.js](https://nodejs.org) 22 ya da daha yenisi gerekir. Hesap, anahtar ya da ödeme gerekmez.

```bash
npm install
npm run vs -- example                          # küçük bir örnek video yazar: ezgisini ve resimlerini kod üretir
npm run vs -- render example-001-hello-sun     # filmi çıkarır: out/example/001-hello-sun.mp4
```

İlk çıktıda küçük bir tarayıcı iner (yaklaşık 100 MB). Videoyu canlı izleyip değiştirmek için `npm run dev` yazıp http://localhost:3000 adresini aç. Bütün şablonları görmek için `npm run vs -- example --all` yaz. Bir şey çalışmazsa `npm run vs -- doctor` nedenini söyler.

## İçinde ne var?

| Şablon | Ne yapar? | Sen ne getirirsin? |
|---|---|---|
| `song-words` | zıplayan resimler ve büyük sözlerle şarkı | şarkı, resim ya da kısa klip |
| `three-runner` | şarkıya kilitli, birinci şahıs 3B koşu | şarkı |
| `runner` | çekilmiş bir yolda birinci şahıs koşu | şarkı, yol klibi, resimler |
| `arcade-runner` | seviyeli, altın toplamalı atari koşusu | şarkı, seviye başına klip, resimler |
| `sky-dance` | bulutların üstünde uçuş, harfler, donma dansı | şarkı |
| `stage-dance` | sahnede dans eden 3B ekip | şarkı (istersen ücretsiz KayKit modelleri) |
| `story-clips` | kısa kliplerle anlatılan, altyazılı hikâye | karıştırılmış anlatım sesi, klipler |

Yanlarında: tempo ölçümü, çıktıdan önce kare kontrolü, bitmiş film kontrolü (ses seviyesi, donmuş ya da siyah görüntü, Shorts açılışı), filmin tek sayfalık özeti, arka plan temizleme ve ses kitaplığı.

Ayrıntılı belgeler İngilizce: [komutlar](docs/commands.md) · [şablonlar](docs/templates.md) · [zanaat notları](docs/craft.md) · [yol haritası](docs/roadmap.md)

## Dosyaların sende kalır

Videolar (`channels/`), filmler (`out/`) ve ham dosyalar (`inbox/`) bilgisayarında durur, git'e girmez. Anahtarlar ve yerel ayarlar da girmez.

## Lisans

Kod [MIT](LICENSE) lisanslıdır. Filmleri çıkaran Remotion bireyler ve en fazla 3 kişilik şirketler için ücretsizdir; daha büyük şirketlere [şirket lisansı](https://www.remotion.dev/license) gerekir. Ayrıntılar ve teşekkürler: [THIRD_PARTY.md](THIRD_PARTY.md).
