# Sela — Ruang Refleksi Harian

Sela adalah aplikasi web ruang refleksi dan pemantauan suasana hati (*mood tracking*) harian yang dikembangkan dari JagaJiwa. Halaman **Home** berfungsi sebagai *workspace check-in* harian (mood, energi, aktivitas) lengkap dengan rekap 7 hari terakhir. Format penyimpanan `moodData` dipertahankan dari versi asal, sementara data energi dan aktivitas disimpan terpisah di `localStorage`.

> **Catatan:** Halaman lama (`MoodTracker`, `JournalMood`, `TalkRoom`, `Insight`) sudah diselaraskan secara visual dengan beranda, namun belum sepenuhnya dirombak dari sisi arsitektur fitur.

## Fitur Utama

- **Home** — *Check-in* mood, energi, dan aktivitas harian serta ringkasan 7 hari terakhir.
- **Mood** — Kalender mood bulanan dan visualisasi distribusi emosi.
- **Recap** — Tren 7 hari terakhir dan fitur ekspor CSV.
- **Journal** — Catatan jurnal pribadi dengan ringkasan AI (Gemini).
- **Talk** — Ruang ngobrol refleksi berbasis AI dengan riwayat sesi.
- **Reading** — Analisis pola emosi, latihan interaktif (*Gratitude Garden*, *Worry Vault*, *CBT Worksheet*), artikel, dan tautan bantuan krisis.

## Tech Stack

| Layer | Teknologi |
| --- | --- |
| Framework | React 19, TypeScript, Vite |
| Styling | Tailwind CSS, CSS Variables |
| Animasi | Framer Motion |
| Routing | React Router DOM |
| AI SDK | `@google/genai` (Gemini 2.5 Flash Lite) |
| UI & Utilitas | Lucide React, SweetAlert2, React Markdown |
| Container & Server | Docker (multi-stage), Nginx |
| CI/CD | GitHub Actions |

## Struktur Proyek

```text
Sela-Dashboard/
├── deploy/
│   └── nginx.conf
├── src/
│   ├── components/
│   │   ├── Calendar.tsx
│   │   ├── ChatHistorySidebar.tsx
│   │   ├── ChatWindow.tsx
│   │   ├── CountUp.tsx
│   │   ├── Footer.tsx
│   │   ├── GradientText.tsx
│   │   ├── MoodChart.tsx
│   │   ├── Navbar.tsx
│   │   └── StyledPathWithLeaves.tsx
│   ├── pages/
│   │   ├── About.tsx
│   │   ├── ArticleDetail.tsx
│   │   ├── Focus.tsx
│   │   ├── Home.tsx
│   │   ├── Insight.tsx
│   │   ├── JournalMood.tsx
│   │   ├── MoodTracker.tsx
│   │   ├── Recap.tsx
│   │   └── TalkRoom.tsx
│   ├── App.tsx
│   ├── home.css
│   ├── index.css
│   ├── main.tsx
│   ├── vite-env.d.ts
│   └── workspace.css
├── Dockerfile
├── docker-compose.yml
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── vercel.json
├── vite.config.ts
└── README.md
```

## Menjalankan Secara Lokal

### Prasyarat

- **Node.js 22**
- **npm** (menggunakan `package-lock.json`)

### Langkah Setup

```bash
git clone <repository-url>
cd Sela-Dashboard
npm ci
cp .env.example .env
npm run dev
```

Isi `VITE_GEMINI_API_KEY` di dalam `.env`, lalu buka `http://localhost:5173`.

## Environment Variables

| Nama | Wajib | Keterangan |
| --- | --- | --- |
| `VITE_GEMINI_API_KEY` | Ya | API key Gemini untuk fitur ringkasan jurnal, Talk Room, dan analisis insight. |

> **Peringatan:** Variabel berawalan `VITE_` ikut ter-bundle ke sisi klien saat build. Jangan gunakan API key dengan hak akses sensitif di konfigurasi ini.

## Docker & Health Check

```bash
docker build -t sela .
docker run --rm -p 8080:8080 sela
```

Atau menggunakan Docker Compose:

```bash
docker compose up -d --build
```

Endpoint *liveness* Nginx tersedia di `GET /healthz` (`200 OK` menandakan container aktif, bukan status layanan AI eksternal).

## CI/CD

Workflow GitHub Actions berjalan pada `push` dan `pull_request` ke branch utama dengan tahapan:

1. `npm run typecheck`
2. `npm run build`
3. Build image Docker dan cek `/healthz`

Pastikan *secrets* dan variabel lingkungan sudah diatur sebelum mengaktifkan *deploy* otomatis.

## Deployment ke Vercel

1. *Push* kode ke GitHub, GitLab, atau Bitbucket.
2. Impor repositori di [Vercel Dashboard](https://vercel.com/new) (preset **Vite** otomatis terdeteksi).
3. Tambahkan `VITE_GEMINI_API_KEY` pada bagian Environment Variables.
4. Jalankan *deploy* (atau lewat CLI: `vercel --prod`).

SPA *fallback* sudah dikonfigurasi di `vercel.json`:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

## Penyimpanan Data & Integrasi

- Seluruh data (`moodData`, `selaEnergy`, `selaActivity`, jurnal, riwayat obrolan, latihan) disimpan di **`localStorage`** browser.
- Ekspor CSV hanya memuat data 7 hari terakhir (tanggal, mood, energi, aktivitas) dan **tidak** menyertakan isi jurnal.
- Data dapat hilang saat *cache*/storage dibersihkan, memakai mode privat, atau berganti perangkat.
- Panggilan Gemini SDK dilakukan langsung dari browser menggunakan `VITE_GEMINI_API_KEY`.

## Keamanan & Batasan Produksi

Proyek ini belum ditujukan untuk *deployment* publik tanpa pengamanan tambahan:

- Belum ada autentikasi maupun manajemen akun.
- Belum ada *backend* atau database terpusat.
- API key terekspos di bundle *frontend*.
- Data lokal tidak terenkripsi.
- Belum ada *rate limiting* di sisi server.

Rekomendasi sebelum rilis publik: pindahkan panggilan AI ke *backend*/serverless function, tambah autentikasi, simpan data di database terenkripsi, pasang *rate limiting* dan *logging*, serta tinjau kepatuhan privasi data (seperti UU PDP / GDPR).

## Scripts

| Command | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Vite |
| `npm run build` | Menghasilkan *build* produksi di `dist/` |
| `npm run preview` | Menjalankan pratinjau hasil *build* |
| `npm run typecheck` | Mengecek tipe TypeScript |
| `npm run lint` | Menjalankan ESLint |

## Kontribusi

1. *Fork* repositori dan buat branch fitur (`git checkout -b feat/nama-fitur`).
2. Lakukan perubahan dan *commit*.
3. Pastikan `npm run typecheck` dan `npm run build` berhasil.
4. Buka *Pull Request*.

