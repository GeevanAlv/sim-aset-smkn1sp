import { Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe, BadRequestException } from '@nestjs/common';
import { DataMasterService } from './data-master.service';

@Controller('api/master')
export class DataMasterController {
  constructor(private readonly dataMasterService: DataMasterService) {}

  // --- KATEGORI ---
  @Get('kategori')
  getKategori() {
    return this.dataMasterService.findAllKategori();
  }

  @Post('kategori')
  createKategori(@Body() body: any) {
    const nama = body.nama || body.namaKategori;
    if (!nama) throw new BadRequestException('Nama kategori wajib diisi');
    return this.dataMasterService.createKategori({
      nama,
      deskripsi: body.deskripsi,
      masaManfaatBulan:
        body.masaManfaatBulan !== undefined ? Number(body.masaManfaatBulan) : undefined,
    });
  }

  @Put('kategori/:id')
  updateKategori(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    const nama = body.nama || body.namaKategori;
    return this.dataMasterService.updateKategori(id, {
      nama,
      deskripsi: body.deskripsi,
      masaManfaatBulan:
        body.masaManfaatBulan !== undefined ? Number(body.masaManfaatBulan) : undefined,
    });
  }

  @Delete('kategori/:id')
  deleteKategori(@Param('id', ParseIntPipe) id: number) {
    return this.dataMasterService.deleteKategori(id);
  }

  // --- SATUAN ---
  @Get('satuan')
  getSatuan() {
    return this.dataMasterService.findAllSatuan();
  }

  @Post('satuan')
  createSatuan(@Body() body: any) {
    const nama = body.nama || body.namaSatuan;
    if (!nama) throw new BadRequestException('Nama satuan wajib diisi');
    return this.dataMasterService.createSatuan({ nama });
  }

  @Put('satuan/:id')
  updateSatuan(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    const nama = body.nama || body.namaSatuan;
    return this.dataMasterService.updateSatuan(id, { nama });
  }

  @Delete('satuan/:id')
  deleteSatuan(@Param('id', ParseIntPipe) id: number) {
    return this.dataMasterService.deleteSatuan(id);
  }

  // --- PENANGGUNG JAWAB ---
  @Get('penanggung-jawab')
  getPenanggungJawab() {
    return this.dataMasterService.findAllPenanggungJawab();
  }

  @Post('penanggung-jawab')
  createPenanggungJawab(@Body() body: any) {
    const nama = body.nama || body.namaLengkap;
    if (!body.nip) throw new BadRequestException('NIP wajib diisi');
    if (!nama) throw new BadRequestException('Nama penanggung jawab wajib diisi');
    return this.dataMasterService.createPenanggungJawab({
      nip: body.nip,
      nama,
      jabatan: body.jabatan || '-',
    });
  }

  @Put('penanggung-jawab/:id')
  updatePenanggungJawab(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    const nama = body.nama || body.namaLengkap;
    return this.dataMasterService.updatePenanggungJawab(id, {
      nip: body.nip,
      nama,
      jabatan: body.jabatan,
    });
  }

  @Delete('penanggung-jawab/:id')
  deletePenanggungJawab(@Param('id', ParseIntPipe) id: number) {
    return this.dataMasterService.deletePenanggungJawab(id);
  }
}
