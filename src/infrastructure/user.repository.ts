import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { User, UserStatusOptions } from '../domain/user';
import { UserRepositoryInterface } from '../domain/user.repository.interface';
import { User as PrismaUser } from '../generated/prisma/client';

@Injectable()
export class UserRepository implements UserRepositoryInterface {
  constructor(private readonly prisma: PrismaService) {}

  private reconstruct(row: PrismaUser): User {
    return User.reconstruct({ ...row, status: row.status as UserStatusOptions });
  }

  async findById(id: User['id']): Promise<User | undefined> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? this.reconstruct(row) : undefined;
  }

  async save(user: User): Promise<void> {
    const { id, ...rest } = user.toPlain();
    await this.prisma.user.upsert({ where: { id }, create: { id, ...rest }, update: rest });
  }
}
