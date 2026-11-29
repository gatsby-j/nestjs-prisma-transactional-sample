import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { PrismaService } from './prisma.service';
import { Channel } from '../domain/channel';
import { ChannelRepositoryInterface } from '../domain/channel.repository.interface';
import { User } from '../domain/user';
import {
  Channel as PrismaChannel,
  ChannelMember as PrismaChannelMember,
} from '../generated/prisma/client';

type ChannelRow = PrismaChannel & { members: PrismaChannelMember[] };

@Injectable()
export class ChannelRepository implements ChannelRepositoryInterface {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>,
  ) {}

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

  async findById(id: Channel['id']): Promise<Channel | undefined> {
    const row = await this.txHost.tx.channel.findUnique({
      where: { id },
      include: { members: true },
    });
    return row ? this.reconstruct(row) : undefined;
  }

  async findByMemberId(userId: User['id']): Promise<Channel[]> {
    const rows = await this.txHost.tx.channel.findMany({
      where: { members: { some: { userId } } },
      include: { members: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => this.reconstruct(row));
  }

  async save(channel: Channel): Promise<void> {
    const { id, name, members } = channel.toPlain();
    await this.txHost.tx.channel.upsert({ where: { id }, create: { id, name }, update: { name } });
    await this.txHost.tx.channelMember.deleteMany({ where: { channelId: id } });
    await this.txHost.tx.channelMember.createMany({
      data: members.map((member) => ({ channelId: id, ...member })),
    });
  }
}
