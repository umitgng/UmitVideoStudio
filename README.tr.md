# UmitVideoStudio

Claude Code gibi bir yapay zekâ yardımcısıyla birlikte YouTube Shorts ve uzun video yap: anlatımlı hikâye, konuşan çizgi film, şarkı, dans, 3B koşu. Seni fikirden yayına kadar götürür, videoyu kendi bilgisayarında yapar ve her adımda onayını bekler. Kod bilmen gerekmez.

[English](README.md)

> **Erken sürüm.** Aşağıdakilerin hepsi bugün çalışıyor; sırada ne olduğu [yol haritasında](docs/roadmap.md).

## Yapay zekâ yardımcısıyla başla

[Node.js](https://nodejs.org) 22 ya da daha yenisi, git ve [Claude Code](https://claude.com/claude-code) gerekir. Claude Code'a şunu yaz:

```
/plugin install umit-video-studio --marketplace umitgng/UmitVideoStudio
```

Sonra **"YouTube videosu yapmak istiyorum"** de. Gerekenleri kurar ve fikrinden başlar. İstersen bu repoyu klonla, klasörde Claude Code'u aç ve aynısını söyle. Başka yardımcılar yolu [AGENTS.md](AGENTS.md) ile bulur.

| Aşama | Önüne ne gelir? | Neye karar verirsin? |
|---|---|---|
| fikir | fikrin yoksa üç öneri | konu, izleyici, süre |
| metin | senaryo ya da şarkı sözü | her cümle |
| görünüm | aynı anın birkaç farklı çizimi | tarz |
| ses | seslendirme, şarkı, müzik | hangisi, para harcanacak mı |
| taslak | filmin tamamı | ne değişsin |
| film | bitmiş, kontrol edilmiş film | onay |
| yayın | başlık, açıklama, kapak, YouTube'un soruları | düğmeye sen basarsın |

İstediğin yerde bırak: kararların videonun yanında saklanır, kaldığın yerden devam edersin.

**Kaça mal olur?** Bu proje ücretsizdir ve her adımın ücretsiz bir yolu vardır. ElevenLabs, Suno, Google Flow, fal gibi servisler daha fazlasını yapar; bir şey sipariş edilmeden önce fiyatını duyarsın ([ne yaparlar, kaça mal olurlar](docs/services/README.md)). Yapay zekâ yardımcının kendi ücreti ayrıdır.

## Ya da elle

Yalnız [Node.js](https://nodejs.org) gerekir. Hesap, anahtar ya da ödeme gerekmez.

```bash
npm install
npm run vs -- example                          # küçük bir örnek video yazar: ezgisini ve resimlerini kod üretir
npm run vs -- render example-001-hello-sun     # filmi çıkarır: out/example/001-hello-sun.mp4
```

İlk çıktıda küçük bir tarayıcı iner (yaklaşık 130 MB). Videoyu canlı izleyip değiştirmek için `npm run dev` yazıp http://localhost:3000 adresini aç. Bütün şablonları görmek için `npm run vs -- example --all` yaz. Bir şey çalışmazsa `npm run vs -- doctor` nedenini söyler.

Her değişiklik Windows ve Linux'ta denenir. Mac'te de çalışacak biçimde yazıldı, ama orada düzenli denenmiyor; uyarlanması gereken bir şey çıkarsa yapay zekâ yardımcın yapabilir, düzeltmeni bize de gönderebilirsin.

## İçinde ne var?

| Şablon | Ne yapar? | Sen ne getirirsin? |
|---|---|---|
| `song-words` | zıplayan resimler ve büyük sözlerle şarkı | şarkı, resim ya da kısa klip |
| `three-runner` | şarkıya kilitli, birinci şahıs 3B koşu | şarkı |
| `runner` | çekilmiş bir yolda birinci şahıs koşu | şarkı, yol klibi, resimler |
| `arcade-runner` | seviyeli, altın toplamalı atari koşusu | şarkı, seviye başına klip, resimler |
| `sky-dance` | bulutların üstünde uçuş, harfler, donma dansı | şarkı |
| `stage-dance` | sahnede dans eden 3B ekip | şarkı (istersen ücretsiz KayKit modelleri) |
| `story-clips` | kısa kliplerle anlatılan, altyazılı hikâye | seslendirme (taslak için bilgisayarın sesi de olur), resim ya da klip |
| `cartoon` | 3B mekânlarda hareket eden ve konuşan çizgi karakterler, dudaklar sese oturur | seslendirme; karakterler, mekânlar ve efektler hazır gelir |

Yanlarında: seslendirmeye oturan altyazı, ses ve müzik karıştırma, kodla üretilen müzik, ses efekti ve resim, tempo ölçümü, çıktıdan önce kare kontrolü, bitmiş film kontrolü (ses seviyesi, donmuş ya da siyah görüntü, Shorts açılışı), filmin tek sayfalık özeti, arka plan temizleme ve ses kitaplığı.

Ayrıntılı belgeler İngilizce: [rehber](docs/guide/README.md) · [komutlar](docs/commands.md) · [şablonlar](docs/templates.md) · [çizgi film](docs/cartoon.md) · [zanaat notları](docs/craft.md) · [yol haritası](docs/roadmap.md)

## Dosyaların sende kalır

Videolar (`channels/`), filmler (`out/`) ve ham dosyalar (`inbox/`) bilgisayarında durur, git'e girmez. Anahtarlar ve yerel ayarlar da girmez.

## Lisans

Kod [MIT](LICENSE) lisanslıdır. Filmleri çıkaran Remotion bireyler ve en fazla 3 kişilik şirketler için ücretsizdir; daha büyük şirketlere [şirket lisansı](https://www.remotion.dev/license) gerekir. Ayrıntılar ve teşekkürler: [THIRD_PARTY.md](THIRD_PARTY.md).
