# 📄 PRD — DisputeOps Agent (v1.0)
**Product Requirements Document: Agen AI Otonom Investigasi Retur & Deteksi Fraud E-Commerce**

## 1. Ringkasan Eksekutif
**DisputeOps Agent** membantu pemilik toko UMKM *online* menangani tiket komplain/retur secara cepat, transparan, dan aman dari penyalahgunaan (*return fraud*) dengan menggabungkan:
- **Investigasi Otonom (*Task Decomposition* & *Tool Calling*):** Agen menjalankan 4 alat investigasi (`check_courier_tracking`, `query_order_and_buyer`, `analyze_evidence_photo`, `check_store_policy`).
- **Mesin Skor Risiko Deterministik (0–100):** Perhitungan transparan dan teruji atas 4 bobot (`history` 0–40, `timing` 0–20, `visual` 0–25, `value` 0–15).
- **Gerbang *Human-in-the-Loop* (HITL):** Aksi finansial (`execute_refund`, `issue_voucher_or_reship`, `send_dispute_response`) **tidak pernah** dieksekusi sebelum operator menekan **Approve**, **Modify**, atau **Reject**.
- **Hybrid Fallback (< 8 detik):** Otomatis beralih ke mesin deterministik lokal jika `GEMINI_API_KEY` tidak diatur atau Gemini API melewati batas waktu 8 detik.

## 2. Pengguna Target & Mode Akses
- **Guest-First Demo Mode:** Langsung siap uji dengan 5 skenario sintetis (`#DSP-1001` s.d. `#DSP-1005`) dan 1-klik **Reset Demo**.
- **Akun Operator Opsional:** `demo.seller@disputeops.id` / `TechLeague2026!`.

## 3. Spesifikasi Fungsional Inti
1. **Dasbor Antrean (`/`):** Menampilkan 3 KPI utama (*Dana Terselamatkan*, *Rata-rata Investigasi*, *Perlu HITL*), filter status/risiko, pencarian resi/SKU/pembeli, dan modal `+ Simulasi Tiket`.
2. **Ruang Investigasi & HITL (`/disputes/[id]`):** Tata letak 3 kolom (Konteks & Foto Bukti, Live Agent Trace Stepper + Raw JSON Logs, Fraud Risk Score Meter + Gerbang HITL).
3. **Kebijakan Garansi (`/policies`):** Pengaturan batas jam klaim, ambang skor risiko rendah/sedang, ambang nilai anomali, dan persentase kompensasi *voucher*.
4. **Audit Trail (`/audit`):** Catatan keputusan HITL permanen, penghematan margin, draf pesan terkirim, serta ekspor CSV (`GET /api/audit/export`).
