import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { Channel } from '../domain/channel';
import { ChannelRepositoryInterface } from '../domain/channel.repository.interface';
import { User } from '../domain/user';
import {
  Channel as PrismaChannel,
  ChannelMember as PrismaChannelMember,
  Prisma,
} from '../generated/prisma/client';

type ChannelRow = PrismaChannel & { members: PrismaChannelMember[] };

@Injectable()
export class ChannelRepository implements ChannelRepositoryInterface {
  constructor(private readonly prisma: PrismaService) {}

  private reconstruct(row: ChannelRow): Channel {
    return Channel.reconstruct({
      id: row.id,
      name: row.name,
      members: row.members.map((member) => ({
        userId: member.userId,
        role: member.role,
      })),
    });
  }

  async findById(id: Channel['id'], tx?: Prisma.TransactionClient): Promise<Channel | undefined> {
    const client = tx ?? this.prisma;
    const row = await client.channel.findUnique({ where: { id }, include: { members: true } });
    return row ? this.reconstruct(row) : undefined;
  }

  async findByMemberId(userId: User['id'], tx?: Prisma.TransactionClient): Promise<Channel[]> {
    const client = tx ?? this.prisma;
    const rows = await client.channel.findMany({
      where: { members: { some: { userId } } },
      include: { members: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => this.reconstruct(row));
  }

  async save(channel: Channel, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    const { id, name, members } = channel.toPlain();
    await client.channel.upsert({ where: { id }, create: { id, name }, update: { name } });
    await client.channelMember.deleteMany({ where: { channelId: id } });
    await client.channelMember.createMany({
      data: members.map((member) => ({ channelId: id, ...member })),
    });
  }
}
