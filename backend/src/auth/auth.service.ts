import { Injectable, UnauthorizedException, BadRequestException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      throw new UnauthorizedException('Username atau password salah');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Akun Anda tidak aktif. Hubungi administrator.');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const { password: _, ...result } = user;
    return result;
  }

  async login(username: string, password: string) {
    const user = await this.validateUser(username, password);

    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      nama: user.nama,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        username: user.username,
        nama: user.nama,
        email: user.email,
        role: user.role,
      },
    };
  }

  async register(data: {
    username: string;
    password: string;
    nama: string;
    email?: string;
    role?: string;
  }) {
    // Check if username already exists
    const existing = await this.prisma.user.findUnique({
      where: { username: data.username },
    });
    if (existing) {
      throw new ConflictException('Username sudah digunakan');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await this.prisma.user.create({
      data: {
        username: data.username,
        password: hashedPassword,
        nama: data.nama,
        email: data.email || null,
        role: data.role || 'OPERATOR',
      },
    });

    const { password: _, ...result } = user;
    return result;
  }

  async findAllUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        nama: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { id: 'desc' },
    });
  }

  async updateUser(id: number, data: any) {
    const updateData: any = {};
    if (data.nama) updateData.nama = data.nama;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.role) updateData.role = data.role;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 10);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: updateData,
    });

    const { password: _, ...result } = user;
    return result;
  }

  async deleteUser(id: number) {
    return this.prisma.user.delete({ where: { id } });
  }

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new UnauthorizedException('User tidak ditemukan');
    const { password: _, ...result } = user;
    return result;
  }

  async updateOwnProfile(userId: number, data: { nama?: string; email?: string }) {
    const updateData: any = {};
    if (data.nama && data.nama.trim()) updateData.nama = data.nama.trim();
    if (data.email !== undefined) updateData.email = data.email ? data.email.trim() : null;

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });
    const { password: _, ...result } = user;
    return result;
  }

  async changeOwnPassword(userId: number, currentPassword: string, newPassword: string) {
    if (!currentPassword || !newPassword) {
      throw new BadRequestException('Password lama dan password baru wajib diisi');
    }
    if (newPassword.length < 6) {
      throw new BadRequestException('Password baru minimal 6 karakter');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User tidak ditemukan');

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new BadRequestException('Password saat ini tidak sesuai');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: 'Password berhasil diperbarui' };
  }

  /**
   * Seed admin user if no users exist
   */
  async seedAdmin() {
    const count = await this.prisma.user.count();
    if (count === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await this.prisma.user.create({
        data: {
          username: 'admin',
          password: hashedPassword,
          nama: 'Administrator',
          email: 'admin@smkn1sp.sch.id',
          role: 'ADMIN',
        },
      });
      console.log('✅ Default admin user created (admin / admin123)');
    }
  }
}
