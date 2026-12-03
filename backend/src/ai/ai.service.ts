import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface NotaItem {
  namaBarang: string;
  qty: number;
  satuan: string;
  hargaSatuan: number;
  totalHarga: number;
  spesifikasi?: string;
}

export interface ScanNotaResponse {
  success: boolean;
  isDemo: boolean;
  message: string;
  data: {
    namaToko: string;
    tanggal: string;
    nomorNota: string;
    items: NotaItem[];
    totalNota: number;
    catatan?: string;
  };
}

export interface DiagnosisKerusakanResponse {
  success: boolean;
  isDemo: boolean;
  message: string;
  data: {
    gejalaKerusakan: string;
    tingkatKeparahan: 'Rusak Ringan' | 'Rusak Sedang' | 'Rusak Berat';
    komponenTerdampak: string;
    estimasiBiayaPerbaikan: number;
    rekomendasiTindakan: string;
    saranPencegahan: string;
    urgensi: 'Rendah' | 'Sedang' | 'Tinggi';
  };
}

export interface CopilotChatResponse {
  success: boolean;
  reply: string;
  suggestions?: string[];
  source?: 'gemini-live' | 'local-smart-engine';
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private runtimeApiKey: string | null = null;

  constructor(private readonly prisma: PrismaService) {}

  setApiKey(key: string) {
    this.runtimeApiKey = key ? key.trim() : null;
  }

  private readonly geminiFallbackModels = [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
  ];

  private async callGeminiWithFallback(
    apiKey: string,
    payload: any,
  ): Promise<{ ok: boolean; status: number; data?: any; errorText?: string; modelUsed?: string }> {
    let lastStatus = 500;
    let lastErrorText = '';

    for (const model of this.geminiFallbackModels) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          },
        );

        if (res.ok) {
          const data = await res.json();
          return { ok: true, status: res.status, data, modelUsed: model };
        }

        lastStatus = res.status;
        lastErrorText = await res.text().catch(() => '');

        // Try next model on quota limit (429), overload (503), or missing model (404)
        if (res.status === 429 || res.status === 503 || res.status === 404) {
          this.logger.warn(`Model ${model} unavailable (HTTP ${res.status}), trying next fallback model...`);
          continue;
        }

        // Non-retriable client error (e.g. invalid key 400/401/403)
        return { ok: false, status: res.status, errorText: lastErrorText };
      } catch (err: any) {
        this.logger.warn(`Network error calling ${model}: ${err.message}`);
        lastErrorText = err.message;
      }
    }

    return { ok: false, status: lastStatus, errorText: lastErrorText };
  }

  getEffectiveApiKey(overrideKey?: string): string | null {
    if (overrideKey && overrideKey.trim()) return overrideKey.trim();
    if (this.runtimeApiKey && this.runtimeApiKey.trim()) return this.runtimeApiKey.trim();
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
      return process.env.GEMINI_API_KEY.trim();
    }
    return null;
  }

  private normalizeSatuanName(raw?: string): string {
    const clean = (raw || '').trim();
    if (!clean) return 'Pcs';
    const lower = clean.toLowerCase().replace(/[^a-z0-9]/g, '');

    const map: Record<string, string> = {
      pcs: 'Pcs', pc: 'Pcs', bh: 'Pcs', buah: 'Pcs', biji: 'Pcs', btg: 'Pcs', batang: 'Pcs', eks: 'Pcs', eksemplar: 'Pcs',
      unit: 'Unit',
      pack: 'Pack', pak: 'Pack', paks: 'Pack', packs: 'Pack', bks: 'Pack', bungkus: 'Pack', slop: 'Pack',
      ktk: 'Kotak', kotak: 'Kotak', box: 'Kotak', dus: 'Kotak', dos: 'Kotak', kardus: 'Kotak',
      rim: 'Rim', ream: 'Rim',
      karton: 'Karton', ctn: 'Karton',
      rol: 'Roll', roll: 'Roll', gulung: 'Roll',
      lbr: 'Lembar', lmbr: 'Lembar', lembar: 'Lembar',
      lsn: 'Lusin', lusin: 'Lusin', doz: 'Lusin',
      btl: 'Botol', botol: 'Botol',
      set: 'Set', paket: 'Set', pkt: 'Set',
      ltr: 'Liter', liter: 'Liter', l: 'Liter',
      kg: 'Kg', kilogram: 'Kg', kilo: 'Kg',
      mtr: 'Meter', meter: 'Meter', m: 'Meter',
    };

    return map[lower] || clean.charAt(0).toUpperCase() + clean.slice(1);
  }

  // ─────────────────────────────────────────────────────────────
  // 1. SMART OCR SCAN NOTA
  // ─────────────────────────────────────────────────────────────
  async scanNota(
    fileBuffer: Buffer,
    mimeType: string,
    apiKeyOverride?: string,
  ): Promise<ScanNotaResponse> {
    const apiKey = this.getEffectiveApiKey(apiKeyOverride);

    if (!apiKey) {
      this.logger.warn('GEMINI_API_KEY belum disetel. Menggunakan mode demonstrasi AI.');
      return this.getMockDemoScan();
    }

    try {
      const base64Image = fileBuffer.toString('base64');
      const prompt = `
Kamu adalah sistem AI OCR cerdas untuk inventarisasi sarana dan prasarana sekolah SMK Negeri 1 Simpang Pematang.
Tugasmu adalah menganalisis gambar nota, kuitansi, faktur belanja, atau tanda terima barang ini, lalu mengekstrak data belanja secara akurat.

Harap kembalikan HANYA format JSON valid tanpa tanda kutip markdown (\`\`\`json atau \`\`\`), dengan struktur:
{
  "namaToko": "Nama toko / CV penyedia jika terbaca, atau 'Toko Rekanan'",
  "tanggal": "YYYY-MM-DD (jika tidak ada tahun, gunakan tahun sekarang 2026)",
  "nomorNota": "Nomor faktur/nota jika ada, atau generate nomor acak seperti NOTA-2026-001",
  "items": [
    {
      "namaBarang": "Nama barang atau bahan praktik secara lengkap dan jelas",
      "qty": 1,
      "satuan": "Pilih SATU satuan baku saja dari daftar berikut: Pcs | Pack | Kotak | Rim | Unit | Karton | Roll | Lembar | Lusin | Botol | Set | Meter | Kg | Liter (ubah singkatan seperti ktk/dus/box -> Kotak, pak/paks/bks -> Pack, bh/buah/eks -> Pcs, lbr/lmbr -> Lembar, lsn -> Lusin)",
      "hargaSatuan": 100000,
      "totalHarga": 100000,
      "spesifikasi": "Spesifikasi, merk, tipe jika tertera di nota"
    }
  ],
  "totalNota": 100000,
  "catatan": "Catatan ringkas jika ada"
}
`;

      const geminiRes = await this.callGeminiWithFallback(apiKey, {
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType || 'image/jpeg',
                  data: base64Image,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      });

      if (!geminiRes.ok) {
        this.logger.error(`Gemini scanNota failed (HTTP ${geminiRes.status}): ${geminiRes.errorText}`);
        const msg =
          geminiRes.status === 429
            ? 'Kuota harian gratis API Key Gemini habis. Menampilkan pratinjau simulasi.'
            : 'Gemini API mengembalikan error. Menampilkan pratinjau data simulasi.';
        return this.getMockDemoScan(msg);
      }

      const result = geminiRes.data;
      const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      const parsedData = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);

      return {
        success: true,
        isDemo: false,
        message: 'Nota berhasil diekstrak dengan Gemini AI!',
        data: {
          namaToko: parsedData.namaToko || 'Toko Perlengkapan',
          tanggal: parsedData.tanggal || new Date().toISOString().split('T')[0],
          nomorNota: parsedData.nomorNota || `NOTA-${Date.now().toString().slice(-4)}`,
          items: Array.isArray(parsedData.items)
            ? parsedData.items.map((it: any) => ({
                ...it,
                satuan: this.normalizeSatuanName(it.satuan),
              }))
            : [],
          totalNota: parsedData.totalNota || 0,
          catatan: parsedData.catatan || 'Diekstrak otomatis via Gemini Vision AI',
        },
      };
    } catch (err: any) {
      this.logger.error(`Gagal memproses AI OCR: ${err.message}`);
      return this.getMockDemoScan('Gagal menghubungi server AI. Menampilkan simulasi data nota SMK.');
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 2. AI VISION DIAGNOSIS KERUSAKAN ASET FISIK
  // ─────────────────────────────────────────────────────────────
  async diagnosaKerusakan(
    fileBuffer: Buffer,
    mimeType: string,
    namaAset?: string,
    deskripsiAwal?: string,
    apiKeyOverride?: string,
  ): Promise<DiagnosisKerusakanResponse> {
    const apiKey = this.getEffectiveApiKey(apiKeyOverride);

    if (!apiKey) {
      this.logger.warn('GEMINI_API_KEY belum disetel. Menggunakan simulasi diagnosis AI.');
      return this.getMockDiagnosis(namaAset);
    }

    try {
      const hasImage = fileBuffer && fileBuffer.length > 0;
      const prompt = `
Kamu adalah Teknisi Spesialis dan Ahli Pemeliharaan Sarana & Prasarana SMK Negeri 1 Simpang Pematang.
Nama Aset Terlapor: ${namaAset || 'Aset Sekolah'}
Laporan Awal Pengguna: ${deskripsiAwal || 'Tidak ada catatan'}

Tugasmu: ${hasImage ? 'Analisis foto kerusakan fisik aset ini dengan teliti.' : 'Berikan diagnosis awal berdasarkan nama aset dan laporan pengguna.'}
Berikan diagnosis teknis dalam format JSON MURNI tanpa markdown kutip (\`\`\`json):
{
  "gejalaKerusakan": "Deskripsi singkat gejala kerusakan fisik yang terlihat pada foto",
  "tingkatKeparahan": "Rusak Ringan" atau "Rusak Sedang" atau "Rusak Berat",
  "komponenTerdampak": "Nama komponen, sparepart, atau modul yang perlu diperbaiki/diganti",
  "estimasiBiayaPerbaikan": 150000,
  "rekomendasiTindakan": "Langkah teknis perbaikan bertahap untuk teknisi",
  "saranPencegahan": "Tips perawatan preventif agar kerusakan serupa tidak terulang",
  "urgensi": "Rendah" atau "Sedang" atau "Tinggi"
}
`;

      const parts: any[] = [{ text: prompt }];
      if (hasImage) {
        parts.push({
          inlineData: {
            mimeType: mimeType || 'image/jpeg',
            data: fileBuffer.toString('base64'),
          },
        });
      }

      const geminiRes = await this.callGeminiWithFallback(apiKey, {
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      });

      if (!geminiRes.ok) {
        this.logger.error(`Gemini diagnosaKerusakan failed (HTTP ${geminiRes.status}): ${geminiRes.errorText}`);
        const fallback = this.getMockDiagnosis(namaAset);
        if (geminiRes.status === 429) {
          fallback.message = 'Kuota harian gratis API Key Gemini habis. Menampilkan diagnosis simulasi.';
        }
        return fallback;
      }

      const result = geminiRes.data;
      const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);

      return {
        success: true,
        isDemo: false,
        message: 'Foto kerusakan berhasil dianalisis dengan Gemini AI Vision!',
        data: {
          gejalaKerusakan: parsed.gejalaKerusakan || 'Terjadi penurunan fungsi fisik komponen',
          tingkatKeparahan: parsed.tingkatKeparahan || 'Rusak Sedang',
          komponenTerdampak: parsed.komponenTerdampak || 'Modul internal / konektor',
          estimasiBiayaPerbaikan: Number(parsed.estimasiBiayaPerbaikan) || 250000,
          rekomendasiTindakan: parsed.rekomendasiTindakan || 'Periksa sambungan kabel dan bersihkan debu pendingin',
          saranPencegahan: parsed.saranPencegahan || 'Lakukan servis pembersihan berkala tiap 3 bulan',
          urgensi: parsed.urgensi || 'Sedang',
        },
      };
    } catch (err: any) {
      this.logger.error(`Gagal diagnosa AI: ${err.message}`);
      return this.getMockDiagnosis(namaAset);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 3. SARPRAS AI COPILOT / CHATBOT DASHBOARD
  // ─────────────────────────────────────────────────────────────
  async copilotChat(
    userMessage: string,
    history: Array<{ role: string; content: string }> = [],
    apiKeyOverride?: string,
  ): Promise<CopilotChatResponse> {
    const apiKey = this.getEffectiveApiKey(apiKeyOverride);

    // Ambil data statistik dan daftar aset lengkap dari database sekolah
    const [totalAset, asets, bhps, pemeliharaanAktif, peminjamanAktif, ruanganList, kategoriList] =
      await Promise.all([
        this.prisma.aset.count(),
        this.prisma.aset.findMany({
          select: {
            nama: true,
            kode: true,
            harga: true,
            kondisi: true,
            tglPengadaan: true,
            kategori: { select: { nama: true } },
            ruangan: { select: { nama: true } },
          },
        }),
        this.prisma.bhp.findMany({
          select: { nama: true, stok: true, stokMinimal: true, satuan: { select: { nama: true } } },
        }),
        this.prisma.pemeliharaan.findMany({
          where: { status: { in: ['Open', 'Proses'] } },
          select: { aset: { select: { nama: true } }, deskripsi: true, status: true },
        }),
        this.prisma.peminjaman.findMany({
          where: { status: 'Dipinjam' },
          select: { aset: { select: { nama: true } }, peminjam: true, tujuan: true, waktuPinjam: true },
        }),
        this.prisma.ruangan.findMany({ select: { nama: true, tipe: true } }),
        this.prisma.kategori.findMany({ select: { nama: true } }),
      ]);

    const totalNilai = asets.reduce((sum, item) => sum + (item.harga || 0), 0);
    const bhpLowStock = bhps.filter((b) => b.stok <= b.stokMinimal);
    const asetRusak = asets.filter((a) => a.kondisi !== 'Baik');

    const dbContext = {
      sekolah: 'SMK Negeri 1 Simpang Pematang',
      totalUnitAset: totalAset,
      totalNilaiAsetRupiah: `Rp ${totalNilai.toLocaleString('id-ID')}`,
      kondisi: {
        baik: asets.filter((a) => a.kondisi === 'Baik').length,
        rusakRingan: asets.filter((a) => a.kondisi === 'Rusak Ringan').length,
        rusakBerat: asets.filter((a) => a.kondisi === 'Rusak Berat').length,
      },
      asets,
      bhps,
      bhpLowStock,
      asetRusak,
      pemeliharaanAktif,
      peminjamanAktif,
      ruanganList,
      kategoriList,
    };

    // JIKA ADA API KEY: Gunakan Gemini Generative AI (Live Reasoning)
    if (apiKey) {
      try {
        const compactContext = {
          sekolah: dbContext.sekolah,
          totalUnit: dbContext.totalUnitAset,
          totalNilai: dbContext.totalNilaiAsetRupiah,
          kondisi: dbContext.kondisi,
          daftarAset: dbContext.asets.map((a) => ({
            nama: a.nama,
            ruangan: a.ruangan?.nama,
            kategori: a.kategori?.nama,
            harga: a.harga,
            kondisi: a.kondisi,
          })),
          daftarBhp: dbContext.bhps.map((b) => ({ nama: b.nama, stok: b.stok, satuan: b.satuan?.nama })),
          peminjamanAktif: dbContext.peminjamanAktif.map((p) => ({ aset: p.aset?.nama, peminjam: p.peminjam, tujuan: p.tujuan })),
          pemeliharaanAktif: dbContext.pemeliharaanAktif.map((m) => ({ aset: m.aset?.nama, deskripsi: m.deskripsi, status: m.status })),
        };

        const systemInstruction = `
Kamu adalah Sarpras AI Copilot, asisten cerdas resmi untuk Sistem Informasi Manajemen & Monitoring Aset SMK Negeri 1 Simpang Pematang.
Jawablah pertanyaan pengguna dengan ramah, akurat, informatif, dan ringkas dalam Bahasa Indonesia menggunakan format Markdown yang rapi.
Jawablah secara spesifik sesuai data inventaris sekolah berikut:
${JSON.stringify(compactContext, null, 2)}
`;

        const geminiRes = await this.callGeminiWithFallback(apiKey, {
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemInstruction}\n\nPertanyaan Pengguna: ${userMessage}` }],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 600,
          },
        });

        if (geminiRes.ok) {
          const result = geminiRes.data;
          const reply = result?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (reply.trim()) {
            return {
              success: true,
              reply,
              source: 'gemini-live',
              suggestions: [
                'Berapa total nilai investasi aset?',
                'Aset apa saja yang sedang rusak?',
                'BHP apa saja yang stoknya menipis?',
              ],
            };
          }
        }
      } catch (err: any) {
        this.logger.warn(`Gemini live chat gagal, beralih ke Smart Local Engine: ${err.message}`);
      }
    }

    // JIKA TANPA API KEY: Gunakan Local Smart Query Engine yang bernalar spesifik
    return this.runLocalSmartQueryEngine(userMessage, dbContext);
  }

  // ─────────────────────────────────────────────────────────────
  // LOCAL SMART QUERY ENGINE (Bisa menjawab spesifik tanpa API key)
  // ─────────────────────────────────────────────────────────────
  private runLocalSmartQueryEngine(question: string, ctx: any): CopilotChatResponse {
    const q = question.toLowerCase();

    // 1. Pertanyaan Aset Rusak / Servis / Perbaikan
    if (q.includes('rusak') || q.includes('servis') || q.includes('perbaikan') || q.includes('masalah')) {
      if (ctx.asetRusak.length === 0) {
        return {
          success: true,
          reply: `Kabar baik! Saat ini **seluruh aset sekolah (${ctx.totalUnitAset} unit) berada dalam kondisi Baik** dan tidak ada yang dilaporkan rusak.`,
          suggestions: ['Berapa total nilai aset?', 'Cek stok BHP', 'Daftar peminjaman'],
          source: 'local-smart-engine',
        };
      }

      const list = ctx.asetRusak
        .map(
          (a: any) =>
            `* **${a.nama}** (${a.ruangan?.nama || 'Tanpa Ruangan'})\n  Kondisi: **${a.kondisi}** | Kategori: ${a.kategori?.nama || '-'}`,
        )
        .join('\n');

      return {
        success: true,
        reply: `Ditemukan **${ctx.asetRusak.length} aset yang memerlukan perhatian/perbaikan** di SMKN 1 Simpang Pematang:\n\n${list}\n\nAnda dapat melihat detail tiket dan foto bukti perbaikan di menu **Pemeliharaan & Perbaikan**.`,
        suggestions: ['Aset apa yang paling mahal?', 'BHP apa yang menipis?', 'Aset di Lab Komputer'],
        source: 'local-smart-engine',
      };
    }

    // 2. Pertanyaan Ruangan Tertentu (Lab Komputer, Bengkel TKR, Lab Kimia, Sarpras)
    if (
      q.includes('lab') ||
      q.includes('laboratorium') ||
      q.includes('bengkel') ||
      q.includes('ruang') ||
      q.includes('sarpras') ||
      q.includes('tkj') ||
      q.includes('tkr') ||
      q.includes('kimia')
    ) {
      let targetKeyword = '';
      if (q.includes('komputer') || q.includes('tkj') || q.includes('rpl')) targetKeyword = 'komputer';
      else if (q.includes('bengkel') || q.includes('tkr') || q.includes('kendaraan')) targetKeyword = 'kendaraan';
      else if (q.includes('kimia')) targetKeyword = 'kimia';
      else if (q.includes('sarpras')) targetKeyword = 'sarana';

      const matchedAsets = ctx.asets.filter((a: any) => {
        const rName = (a.ruangan?.nama || '').toLowerCase();
        return targetKeyword ? rName.includes(targetKeyword) : true;
      });

      if (matchedAsets.length > 0) {
        const list = matchedAsets
          .map(
            (a: any) =>
              `* **${a.nama}** (${a.kode})\n  Nilai: Rp ${(a.harga || 0).toLocaleString('id-ID')} | Kondisi: **${a.kondisi}**`,
          )
          .join('\n');

        const totalNilaiRuang = matchedAsets.reduce((s: number, a: any) => s + (a.harga || 0), 0);

        return {
          success: true,
          reply: `Daftar aset yang terdata di ruangan tersebut (${matchedAsets.length} unit, Total: **Rp ${totalNilaiRuang.toLocaleString('id-ID')}**):\n\n${list}`,
          suggestions: ['Aset apa yang rusak?', 'Berapa total nilai seluruh aset?', 'Cek stok BHP'],
          source: 'local-smart-engine',
        };
      }
    }

    // 3. Pertanyaan Aset Paling Mahal / Termahal / Harga Tertinggi
    if (q.includes('mahal') || q.includes('termahal') || q.includes('tertinggi') || q.includes('terbesar')) {
      const sorted = [...ctx.asets].sort((a: any, b: any) => (b.harga || 0) - (a.harga || 0)).slice(0, 4);
      const list = sorted
        .map(
          (a: any, idx: number) =>
            `${idx + 1}. **${a.nama}** — **Rp ${(a.harga || 0).toLocaleString('id-ID')}**\n   Ruangan: ${a.ruangan?.nama} | Kategori: ${a.kategori?.nama}`,
        )
        .join('\n');

      return {
        success: true,
        reply: `Berikut adalah **aset sekolah dengan nilai investasi tertinggi**:\n\n${list}\n\nSeluruh aset di atas wajib mendapatkan pengawasan dan perawatan berkala secara berkala.`,
        suggestions: ['Aset apa yang rusak?', 'Berapa total seluruh aset?', 'BHP apa yang menipis?'],
        source: 'local-smart-engine',
      };
    }

    // 4. Pertanyaan Peminjaman / Siapa yang Pinjam
    if (q.includes('pinjam') || q.includes('peminjam') || q.includes('peminjaman')) {
      if (ctx.peminjamanAktif.length === 0) {
        return {
          success: true,
          reply: `Saat ini **tidak ada aset yang sedang dipinjam**. Seluruh peralatan inventaris berada lengkap di ruangan/gudang masing-masing.`,
          suggestions: ['Berapa total nilai aset?', 'Aset apa yang rusak?'],
          source: 'local-smart-engine',
        };
      }

      const list = ctx.peminjamanAktif
        .map((p: any) => `* **${p.aset?.nama || 'Aset'}** dipinjam oleh **${p.peminjam}** (Keperluan: *${p.tujuan || '-'}*)`)
        .join('\n');

      return {
        success: true,
        reply: `Terdapat **${ctx.peminjamanAktif.length} transaksi peminjaman aktif** saat ini:\n\n${list}\n\nAnda dapat mencetak Surat Bukti Peminjaman resmi di menu **Utilisasi / Peminjaman**.`,
        suggestions: ['Aset apa yang rusak?', 'Cek stok BHP'],
        source: 'local-smart-engine',
      };
    }

    // 5. Pertanyaan BHP / Stok Habis / Kertas / Spidol / Bahan Praktik
    if (q.includes('bhp') || q.includes('stok') || q.includes('habis') || q.includes('kertas') || q.includes('kabel')) {
      if (ctx.bhpLowStock.length > 0) {
        const list = ctx.bhpLowStock
          .map((b: any) => `* **${b.nama}**: Sisa **${b.stok} ${b.satuan?.nama || 'Unit'}** (Batas Minimal: ${b.stokMinimal})`)
          .join('\n');

        return {
          success: true,
          reply: `⚠️ Ditemukan **${ctx.bhpLowStock.length} jenis Bahan Habis Pakai (BHP) yang stoknya menipis**:\n\n${list}\n\nDisarankan segera mengajukan usulan pengadaan di menu **Pengadaan Barang**.`,
          suggestions: ['Aset apa yang rusak?', 'Berapa total nilai aset?', 'Siapa yang pinjam barang?'],
          source: 'local-smart-engine',
        };
      }

      return {
        success: true,
        reply: `Seluruh stok Barang Habis Pakai (BHP) saat ini **dalam batas aman** di atas ambang batas minimal sekolah.`,
        suggestions: ['Aset apa yang rusak?', 'Berapa total nilai aset?'],
        source: 'local-smart-engine',
      };
    }

    // 6. Pertanyaan Kategori Spesifik (Elektronik, Mesin, Kendaraan, Furnitur)
    if (q.includes('elektronik') || q.includes('mesin') || q.includes('kendaraan') || q.includes('furnitur') || q.includes('mebel')) {
      let targetKat = '';
      if (q.includes('elektronik')) targetKat = 'elektronik';
      else if (q.includes('mesin')) targetKat = 'mesin';
      else if (q.includes('kendaraan')) targetKat = 'kendaraan';
      else if (q.includes('furnitur') || q.includes('mebel')) targetKat = 'furnitur';

      const filtered = ctx.asets.filter((a: any) => (a.kategori?.nama || '').toLowerCase().includes(targetKat));
      const totalNilaiKat = filtered.reduce((s: number, a: any) => s + (a.harga || 0), 0);
      const list = filtered
        .map((a: any) => `* **${a.nama}** (${a.ruangan?.nama}) — Rp ${(a.harga || 0).toLocaleString('id-ID')}`)
        .join('\n');

      return {
        success: true,
        reply: `Daftar aset dalam kategori tersebut (${filtered.length} unit, Total: **Rp ${totalNilaiKat.toLocaleString('id-ID')}**):\n\n${list}`,
        suggestions: ['Aset apa yang paling mahal?', 'Aset apa yang rusak?'],
        source: 'local-smart-engine',
      };
    }

    // 7. Default / Pertanyaan Umum Nilai & Ringkasan Total
    return {
      success: true,
      reply: `Halo! Berdasarkan data terkini di **SMK Negeri 1 Simpang Pematang**:\n\n* **Total Inventaris:** ${ctx.totalUnitAset} unit aset\n* **Total Nilai Investasi:** **${ctx.totalNilaiAsetRupiah}**\n* **Kondisi:** ${ctx.kondisi.baik} Baik, ${ctx.kondisi.rusakRingan} Rusak Ringan, ${ctx.kondisi.rusakBerat} Rusak Berat.\n\nAnda dapat menanyakan hal spesifik seperti:\n* *"Aset apa saja yang rusak?"*\n* *"Aset apa yang ada di Lab Komputer?"*\n* *"Barang apa yang paling mahal?"*\n* *"Siapa yang sedang meminjam barang?"*\n* *"BHP apa yang stoknya menipis?"*`,
      suggestions: [
        'Aset apa saja yang rusak?',
        'Aset apa yang paling mahal?',
        'BHP apa yang menipis?',
        'Aset di Lab Komputer',
      ],
      source: 'local-smart-engine',
    };
  }

  // ─────────────────────────────────────────────────────────────
  // MOCK DEMO FALLBACKS
  // ─────────────────────────────────────────────────────────────
  private getMockDemoScan(customMessage?: string): ScanNotaResponse {
    return {
      success: true,
      isDemo: true,
      message:
        customMessage ||
        'Mode Demo AI: Nota berhasil dianalisis (isi GEMINI_API_KEY di backend/.env untuk memproses nota fisik Anda dengan Gemini AI).',
      data: {
        namaToko: 'CV. BINTANG SARANA EDUKASI & IT',
        tanggal: new Date().toISOString().split('T')[0],
        nomorNota: `INV-BOS-${new Date().getFullYear()}-088`,
        items: [
          {
            namaBarang: 'Kabel UTP Cat6 Belden Original (305 Meter)',
            qty: 2,
            satuan: 'Roll',
            hargaSatuan: 1650000,
            totalHarga: 3300000,
            spesifikasi: 'Belden UTP Cat6 Grey 1000ft',
          },
          {
            namaBarang: 'Konektor RJ45 Cat6 Commscope (Isi 50 pcs)',
            qty: 4,
            satuan: 'Dus',
            hargaSatuan: 175000,
            totalHarga: 700000,
            spesifikasi: 'Gold Plated Pins RJ45 Cat6',
          },
          {
            namaBarang: 'Tang Crimping RJ45 / RJ11 Proskit',
            qty: 5,
            satuan: 'Pcs',
            hargaSatuan: 185000,
            totalHarga: 925000,
            spesifikasi: 'Heavy Duty Ratchet Crimper',
          },
          {
            namaBarang: 'Kertas HVS PaperOne A4 75 Gram',
            qty: 10,
            satuan: 'Rim',
            hargaSatuan: 55000,
            totalHarga: 550000,
            spesifikasi: 'PaperOne All Purpose 75gsm',
          },
        ],
        totalNota: 5475000,
        catatan: 'Belanja Bahan Praktik Lab TKJ & Operasional Sarpras SMKN 1 Simpang Pematang',
      },
    };
  }

  private getMockDiagnosis(namaAset?: string): DiagnosisKerusakanResponse {
    return {
      success: true,
      isDemo: true,
      message: 'Mode Demonstrasi AI Vision: Hasil analisis fisik kerusakan aset.',
      data: {
        gejalaKerusakan: `Terlihat indikasi keausan pada konektor dan penumpukan debu pendingin pada ${namaAset || 'perangkat'}.`,
        tingkatKeparahan: 'Rusak Sedang',
        komponenTerdampak: 'Port antarmuka / Jalur pendingin unit',
        estimasiBiayaPerbaikan: 185000,
        rekomendasiTindakan: '1. Bongkar casing pelindung\n2. Bersihkan debu dengan blower\n3. Lakukan pengujian voltase konektor daya',
        saranPencegahan: 'Gunakan penutup debu saat tidak digunakan dan jadwalkan servis berkala per semester.',
        urgensi: 'Sedang',
      },
    };
  }
}
