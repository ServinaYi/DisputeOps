# FRONTEND.md — Arsitektur & Spesifikasi Frontend DisputeOps Agent

Panduan teknis implementasi *frontend* untuk **DisputeOps Agent** (Next.js 15 App Router + TypeScript + Tailwind CSS).
Untuk seluruh aturan warna, tipografi, grid, tokoh, dan gerak, rujuk [DESIGN.md](DESIGN.md).

---

## 1. Struktur Folder Proyek (`src/`)

```text
src/
├── app/
│   ├── layout.tsx                  # Font Gabarito, Plus Jakarta Sans, JetBrains Mono + Theme
│   ├── page.tsx                    # Dasbor Antrean Sengketa & Metrik Margin
│   ├── disputes/[id]/page.tsx      # Ruang Kendali Investigasi (Panggung + HITL)
│   ├── policies/page.tsx           # Pengaturan Kebijakan Garansi Toko
│   ├── audit/page.tsx              # Log Audit & Ekspor CSV
│   └── api/                        # Route Handlers (disputes, investigate, decide, demo/reset)
├── components/
│   ├── layout/
│   │   ├── TopBar.tsx              # Bilah atas 64px, Ticket Switcher, Toggle Kurangi Gerak
│   │   └── FooterStrip.tsx         # Status sistem satu baris (FR-41 / FR-23)
│   ├── stage/
│   │   ├── InstrumentStage.tsx     # Wadah Panggung Gelap (9+3 grid)
│   │   ├── RiskMeter20.tsx         # Meter 20-sel + skala 0/30/70/100 + rolling digits
│   │   ├── LiveTracePipeline.tsx   # 3-step SVG connector + inline JSON drawer
│   │   └── PerisaiMata.tsx         # SVG Maskot 6 ekspresi + blink/breathe controller
│   ├── workspace/
│   │   ├── EvidenceScanner.tsx     # Foto bukti + 2px scanline + numbered pins
│   │   ├── ScoreBreakdown.tsx      # Daftar 4 bobot deterministik
│   │   ├── HitlGatePanel.tsx       # Terkunci -> Aktif (Approve/Modify/Hold) -> Stempel
│   │   └── AuditLogCard.tsx        # Daftar eksekusi HTTP 200 real-time
│   └── modals/
│       └── SimulateTicketModal.tsx # Form simulasi komplain baru + unggah foto (FR-04)
├── lib/
│   ├── fraud-engine.ts             # Rumus deterministik Fraud Risk Score (0-100)
│   ├── motion.ts                   # Konstanta durasi & spring (motion/react)
│   ├── schemas.ts                  # Validasi Zod untuk input, tool args, dan output AI
│   └── demo-cases.ts               # 5 skenario data sintetis UMKM
└── store/
    └── useDisputeStore.ts          # Zustand store (reducedMotion, activeCase, auditEntries)
```

---

## 2. Manajemen *State* & Alur Data

### 2.1 *Client State* (`useDisputeStore.ts`)
* `reducedMotion: boolean` — disinkronkan dengan `prefers-reduced-motion` dan tombol `Kurangi gerak` di `TopBar`.
* `activeTraceStep: number | null` — melacak langkah *tool* yang sedang dibuka di inspektor JSON.
* `isInvestigating: boolean` — mengunci perpindahan tiket dan menonaktifkan tombol pemicu selama investigasi berjalan.

### 2.2 *Server State* & Sinkronisasi
* Menggunakan **TanStack Query** (atau `fetch` terstruktur dengan `AbortController`) untuk:
  * `GET /api/disputes` — memuat daftar tiket & metrik margin di `/`.
  * `POST /api/disputes/[id]/investigate` — memicu orkestrator agen AI (*ReAct* + *Tool Calling*). Selama menunggu respons server, UI menjalankan animasi progres langkah *Live Trace* yang langsung disinkronkan begitu hasil `agent_tool_logs` tiba.
  * `POST /api/disputes/[id]/decide` — mengirim keputusan HITL (`APPROVE` | `MODIFY` | `HOLD`), nominal, dan draf balasan yang telah disunting, lalu memperbarui `AuditLogCard` dan memicu animasi stempel `TEROTORISASI`.

---

## 3. Spesifikasi Interaksi per Halaman

### 3.1 `/` — Dasbor Antrean Sengketa
* **Komposisi:** Kepala halaman (`8+4` dengan tombol `Simulasi tiket baru` dan `Reset Demo`), 3 kartu metrik (`4+4+4`: Dana Terselamatkan, Tiket Menunggu HITL, Rata-rata Investigasi), dan tabel antrean tiket (`12`).
* **Interaksi:** Filter status (`Semua`, `Baru`, `Menunggu HITL`, `Selesai`), pencarian nomor pesanan, dan klik baris langsung menuju `/disputes/[id]`.

### 3.2 `/disputes/[id]` — Ruang Kendali Investigasi (Halaman Inti)
* **Urutan vertikal:** `TopBar` → Kepala Kasus (`8+4`) → **Panggung Gelap** (`9+3`) → Area Kerja (`7+5`) → `FooterStrip`.
* **Siklus 4 Keadaan Halaman:**
  1. **`NEW` (Belum Diinvestigasi):** Skor `00/100`, 20 sel mati, *Perisai-Mata* `idle`, Gerbang HITL terkunci.
  2. **`INVESTIGATING` (Berjalan):** Tombol berubah `Menginvestigasi…`, *Perisai-Mata* `scanning`, langkah 1→2→3 menyala berurutan dengan konektor SVG, *scanline* menyapu foto bukti.
  3. **`AWAITING_APPROVAL` (Gerbang HITL Terbuka):** Pin bukti `01`/`02` muncul, angka skor bergulir + meter 20-sel menyala, *Perisai-Mata* bereaksi (`alert`/`safe`/`waiting`), panel HITL terbuka dengan draf balasan yang bisa disunting.
  4. **`RESOLVED` (Terotorisasi):** Tombol HITL diganti stempel `TEROTORISASI · HH.MM WIB`, *Perisai-Mata* `resolved`, entri `HTTP 200` masuk ke `AuditLogCard`.

### 3.3 `/policies` — Pengaturan Kebijakan Toko
* **Komposisi (`8+4`):** Formulir batas jam garansi (default `48`), syarat foto wajib, dan ambang risiko tinggi (default `65`) di kiri; ringkasan aturan aktif yang dibaca `check_store_policy` di kanan.

### 3.4 `/audit` — Log Audit & Ekspor CSV
* **Komposisi (`12`):** Tabel kronologis keputusan HITL, selisih rekomendasi agen vs keputusan manusia, *payload webhook* simulasi, dan tombol **Ekspor CSV** (Blob sisi klien).

---

## 4. Kontrak Komponen Utama

```ts
// src/components/stage/PerisaiMata.tsx
export type MascotState = 'idle' | 'scanning' | 'alert' | 'safe' | 'waiting' | 'resolved';
export type SignalTone = 'neutral' | 'safe' | 'caution' | 'risk';

export interface PerisaiMataProps {
  state: MascotState;
  tone: SignalTone;
  reducedMotion?: boolean;
}
```

```ts
// src/components/stage/LiveTracePipeline.tsx
export interface TraceStep {
  id: string;
  toolName: 'cek_resi_ekspedisi' | 'kueri_riwayat_fraud' | 'verifikasi_foto_bukti';
  subtitle: string;
  status: 'idle' | 'running' | 'ok' | 'flag';
  latencyMs?: number;
  payload?: Record<string, unknown>;
}
```

---

## 5. Penanganan Error, Fallback, dan Performa

* **Mode Fallback Deterministik:** Jika `/api/disputes/[id]/investigate` mengembalikan `source: "fallback"`, UI tidak menampilkan kotak error merah; label panggung cukup menampilkan `Sumber: Fallback lokal (deterministik)` dan alur HITL tetap berjalan normal.
* **Zero Layout Shift (CLS = 0):** Kontainer foto bukti menggunakan `aspect-ratio: 16 / 9`, meter 20-sel memiliki tinggi tetap `44px`, dan *Perisai-Mata* memiliki dimensi eksplisit `112 × 132`.
* **Aksesibilitas (WCAG AA):**
  * Seluruh tombol & tab mendukung navigasi keyboard (`Tab`, `Enter`, `Space`) dengan `:focus-visible` 2px.
  * `RiskMeter20` menggunakan `role="meter"` lengkap dengan `aria-valuemin`, `aria-valuemax`, dan `aria-valuenow`.
  * Animasi berkedip/bernapas otomatis berhenti saat `document.hidden === true` atau `reducedMotion === true`.

---

## 6. Gerbang Review Frontend (G1–G3)

Sebelum *code freeze* (4 Januari 2027), setiap halaman wajib lolos 3 gerbang:
* **G1 — Fungsional & Kontrak:** Seluruh fitur P0 berjalan tanpa error konsol, validasi Zod aktif, dan mode *Fallback* teruji saat `GEMINI_API_KEY` dikosongkan.
* **G2 — Gerak & Responsivitas:** Alur *Live Trace*, *scanline* foto, *rolling score*, dan stempel HITL berjalan mulus 60 fps di desktop (`1280px`) dan mobile (`360px`) tanpa *horizontal scroll*.
* **G3 — Kepatuhan Visual (`DESIGN.md`):** Tidak ada hex liar di luar token, tidak ada teks < 13px, angka rupiah/skor memakai `tabular-nums`, dan tombol `Kurangi gerak` berfungsi penuh.
