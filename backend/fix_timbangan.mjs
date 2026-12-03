import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();

// Update Timbangan Digital ke Baik (sudah diperbaiki)
const updated = await p.aset.update({
  where: { id: 12 },
  data: { kondisi: 'Baik' },
  select: { id: true, nama: true, kondisi: true }
});
console.log('Updated:', JSON.stringify(updated));

// Cek semua aset yang kondisinya bukan Baik
const rusak = await p.aset.findMany({
  where: { kondisi: { not: 'Baik' } },
  select: { id: true, nama: true, kondisi: true, ruangan: { select: { nama: true } } }
});
console.log('\nAset kondisi tidak Baik:', JSON.stringify(rusak, null, 2));

await p.$disconnect();
