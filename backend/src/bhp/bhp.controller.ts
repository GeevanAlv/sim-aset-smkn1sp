import { Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe } from '@nestjs/common';
import { BhpService } from './bhp.service';

@Controller('api/bhp')
export class BhpController {
  constructor(private readonly service: BhpService) {}

  @Get()
  getAll() {
    return this.service.findAll();
  }

  @Get('transaksi')
  getAllTransaksi() {
    return this.service.findAllTransaksi();
  }

  @Get(':id')
  getOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() body: any) {
    return this.service.create(body);
  }

  @Post('transaksi')
  createTransaksi(@Body() body: any) {
    return this.service.createTransaksi(body);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.service.update(id, body);
  }

  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.service.delete(id);
  }
}
