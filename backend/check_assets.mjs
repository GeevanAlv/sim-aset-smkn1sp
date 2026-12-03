import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();

const asets = await p.aset.findMany({
  select: {
    id: true,
    nama: true,
    kondisi: true,
    ruangan: { select: { nama: true } },
    kategori: { select: { nama: true } },
  },
  orderBy: { kondisi: 'asc' }
});

const ruangan = await p.ruangan.findMany({ select: { id: true, nama: true, tipe: true } });
const pemeliharaan = await p.pemeliharaan.findMany({
  select: {
    id: true,
    status: true,
    deskripsi: true,
    aset: { select: { nama: true, kondisi: true } }
  }
});

console.log('\n=== RUANGAN ===');
console.log(JSON.stringify(ruangan, null, 2));

console.log('\n=== ASET ===');
console.log(JSON.stringify(asets, null, 2));

console.log('\n=== PEMELIHARAAN ===');
console.log(JSON.stringify(pemeliharaan, null, 2));

await p.$disconnect();
