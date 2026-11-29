import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { User, UserStatusOptions } from '../domain/user';
import { UserRepositoryInterface } from '../domain/user.repository.interface';
import { Prisma, User as PrismaUser } from '../generated/prisma/client';

@Injectable()
export class UserRepository implements UserRepositoryInterface {
  constructor(private readonly prisma: PrismaService) {}

  private reconstruct(row: PrismaUser): User {
    return User.reconstruct({ ...row, status: row.status as UserStatusOptions });
  }

  async findById(id: User['id'], tx?: Prisma.TransactionClient): Promise<User | undefined> {
    const client = tx ?? this.prisma;
    const row = await client.user.findUnique({ where: { id } });
    return row ? this.reconstruct(row) : undefined;
  }

  async save(user: User, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    const { id, ...rest } = user.toPlain();
    await client.user.upsert({ where: { id }, create: { id, ...rest }, update: rest });
  }
}
