import { Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { AsetTetapService } from './aset-tetap.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/aset-tetap')
export class AsetTetapController {
  constructor(private readonly asetTetapService: AsetTetapService) {}

  @Get()
  getAllAset() {
    return this.asetTetapService.findAll();
  }

  @Get('kode/:kode')
  getAsetByKode(@Param('kode') kode: string) {
    return this.asetTetapService.findByKode(kode);
  }

  @Get(':id')
  getAsetById(@Param('id', ParseIntPipe) id: number) {
    return this.asetTetapService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'OPERATOR')
  @Post()
  createAset(@Body() body: any) {
    // Ideally validate body with DTO
    if (body.tglPengadaan) {
      body.tglPengadaan = new Date(body.tglPengadaan);
    }
    return this.asetTetapService.create(body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'OPERATOR')
  @Put(':id')
  updateAset(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    if (body.tglPengadaan) {
      body.tglPengadaan = new Date(body.tglPengadaan);
    }
    return this.asetTetapService.update(id, body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'OPERATOR')
  @Delete(':id')
  deleteAset(@Param('id', ParseIntPipe) id: number) {
    return this.asetTetapService.delete(id);
  }
}
