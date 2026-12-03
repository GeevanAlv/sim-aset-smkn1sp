import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { AuditLogService } from './audit-log.service';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(private readonly auditLogService: AuditLogService) {}

  private extractUserFromHeader(req: any): {
    userId?: number;
    username: string;
    namaUser: string;
    role: string;
  } {
    if (req.user) {
      return {
        userId: req.user.sub || req.user.id,
        username: req.user.username || 'user',
        namaUser: req.user.nama || req.user.username || 'Pengguna',
        role: req.user.role || 'USER',
      };
    }

    const authHeader: string = req.headers?.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.slice(7);
        const payloadPart = token.split('.')[1];
        if (payloadPart) {
          const decoded = JSON.parse(Buffer.from(payloadPart, 'base64').toString('utf8'));
          return {
            userId: decoded.sub,
            username: decoded.username || 'user',
            namaUser: decoded.nama || decoded.username || 'Pengguna',
            role: decoded.role || 'USER',
          };
        }
      } catch {
        // ignore invalid token decode
      }
    }

    return {
      username: 'guest',
      namaUser: 'Pengguna',
      role: 'SYSTEM',
    };
  }

  private resolveModuleAndAction(method: string, path: string, body: any): {
    modul: string;
    aksi: string;
    detail: string;
    skip?: boolean;
  } {
    const cleanPath = path.split('?')[0];

    // Skip noisy AI chat / file upload helper endpoints
    if (cleanPath.startsWith('/api/ai/copilot-chat') || cleanPath.startsWith('/api/upload/foto')) {
      return { modul: 'AI', aksi: 'AI', detail: '', skip: true };
    }

    if (cleanPath === '/api/auth/login') {
      return {
        modul: 'Autentikasi',
        aksi: 'LOGIN',
        detail: `Login ke sistem`,
      };
    }

    if (cleanPath === '/api/auth/change-password') {
      return {
        modul: 'Profil',
        aksi: 'UBAH',
        detail: 'Mengubah kata sandi akun sendiri',
      };
    }

    if (cleanPath === '/api/auth/profile') {
      return {
        modul: 'Profil',
        aksi: 'UBAH',
        detail: `Memperbarui profil (${body?.nama || '-'})`,
      };
    }

    const itemName =
      body?.nama ||
      body?.namaBarang ||
      body?.namaAset ||
      body?.kode ||
      body?.kodeBarang ||
      body?.peminjam ||
      body?.username ||
      body?.deskripsi?.slice(0, 45) ||
      '';

    let aksi = 'UBAH';
    if (method === 'POST') aksi = 'TAMBAH';
    else if (method === 'DELETE') aksi = 'HAPUS';

    let modul = 'Sistem';
    if (cleanPath.startsWith('/api/aset-tetap')) modul = 'Aset Tetap';
    else if (cleanPath.startsWith('/api/bhp/transaksi')) {
      modul = 'BHP';
      aksi = body?.jenis === 'Keluar' ? 'STOK KELUAR' : 'STOK MASUK';
    } else if (cleanPath.startsWith('/api/bhp')) modul = 'BHP';
    else if (cleanPath.startsWith('/api/pengadaan')) modul = 'Pengadaan';
    else if (cleanPath.startsWith('/api/peminjaman')) {
      modul = 'Peminjaman';
      if (cleanPath.includes('/kembali')) aksi = 'KEMBALI';
      else if (method === 'POST') aksi = 'PINJAM';
    } else if (cleanPath.startsWith('/api/pemeliharaan')) {
      modul = 'Pemeliharaan';
      if (method === 'POST') aksi = 'LAPOR';
    } else if (cleanPath.startsWith('/api/gedung') || cleanPath.startsWith('/api/ruangan')) {
      modul = 'Gedung & Ruangan';
    } else if (cleanPath.startsWith('/api/master')) {
      modul = 'Data Master';
    } else if (cleanPath.startsWith('/api/auth')) {
      modul = 'Manajemen User';
    } else if (cleanPath.startsWith('/api/ai')) {
      modul = 'AI Sarpras';
      aksi = 'AI';
    }

    const idSuffix = cleanPath.match(/\/(\d+)(?:\/|$)/)?.[1];
    const targetDesc = itemName ? `"${itemName}"` : idSuffix ? `#${idSuffix}` : '';
    const detail = `${aksi} data pada ${modul}${targetDesc ? ` (${targetDesc})` : ''}`;

    return { modul, aksi, detail };
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const method: string = req.method;

    // Only log mutating operations (POST, PUT, PATCH, DELETE)
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      return next.handle();
    }

    const path: string = req.originalUrl || req.url || '';
    const meta = this.resolveModuleAndAction(method, path, req.body);
    if (meta.skip) {
      return next.handle();
    }

    return next.handle().pipe(
      tap((resData) => {
        let userInfo = this.extractUserFromHeader(req);

        // On login, user comes from response payload
        if (path.startsWith('/api/auth/login') && resData?.user) {
          userInfo = {
            userId: resData.user.id,
            username: resData.user.username,
            namaUser: resData.user.nama || resData.user.username,
            role: resData.user.role,
          };
        }

        void this.auditLogService.createLog({
          userId: userInfo.userId,
          username: userInfo.username,
          namaUser: userInfo.namaUser,
          role: userInfo.role,
          aksi: meta.aksi,
          modul: meta.modul,
          detail: meta.detail,
        });
      }),
    );
  }
}
