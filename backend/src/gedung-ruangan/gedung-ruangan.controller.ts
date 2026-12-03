import { Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe, BadRequestException } from '@nestjs/common';
import { GedungRuanganService } from './gedung-ruangan.service';

@Controller('api')
export class GedungRuanganController {
  constructor(private readonly service: GedungRuanganService) {}

  // --- GEDUNG ---
  @Get('gedung')
  getAllGedung() {
    return this.service.findAllGedung();
  }

  @Post('gedung')
  createGedung(@Body() body: any) {
    const kode = body.kode || body.kodeGedung;
    const nama = body.nama || body.namaGedung;
    if (!kode || !nama) throw new BadRequestException('Kode dan nama gedung wajib diisi');

    return this.service.createGedung({
      kode,
      nama,
      jumlahLantai: Number(body.jumlahLantai || 1),
      luas: Number(body.luas || body.luasM2 || 0),
    });
  }

  @Put('gedung/:id')
  updateGedung(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    const kode = body.kode || body.kodeGedung;
    const nama = body.nama || body.namaGedung;

    return this.service.updateGedung(id, {
      kode,
      nama,
      jumlahLantai: body.jumlahLantai ? Number(body.jumlahLantai) : undefined,
      luas: body.luas !== undefined || body.luasM2 !== undefined ? Number(body.luas || body.luasM2) : undefined,
    });
  }

  @Delete('gedung/:id')
  deleteGedung(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteGedung(id);
  }

  // --- RUANGAN ---
  @Get('ruangan')
  getAllRuangan() {
    return this.service.findAllRuangan();
  }

  @Post('ruangan')
  createRuangan(@Body() body: any) {
    const kode = body.kode || body.kodeRuangan;
    const nama = body.nama || body.namaRuangan;
    if (!kode || !nama) throw new BadRequestException('Kode dan nama ruangan wajib diisi');

    return this.service.createRuangan({
      kode,
      nama,
      tipe: body.tipe || 'Kelas',
      kapasitas: Number(body.kapasitas || 0),
      gedungId: Number(body.gedungId),
      penanggungJawabId: body.penanggungJawabId ? Number(body.penanggungJawabId) : undefined,
    });
  }

  @Put('ruangan/:id')
  updateRuangan(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    const kode = body.kode || body.kodeRuangan;
    const nama = body.nama || body.namaRuangan;

    return this.service.updateRuangan(id, {
      kode,
      nama,
      tipe: body.tipe,
      kapasitas: body.kapasitas !== undefined ? Number(body.kapasitas) : undefined,
      gedungId: body.gedungId ? Number(body.gedungId) : undefined,
      penanggungJawabId: body.penanggungJawabId !== undefined ? (body.penanggungJawabId ? Number(body.penanggungJawabId) : null) : undefined,
    });
  }

  @Delete('ruangan/:id')
  deleteRuangan(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteRuangan(id);
  }
}
