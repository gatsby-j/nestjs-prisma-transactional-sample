import { Channel } from './channel';
import { User } from './user';
import { Prisma } from '../generated/prisma/client';

export const CHANNEL_REPOSITORY_TOKEN = 'ChannelRepository';

export interface ChannelRepositoryInterface {
  findById(id: Channel['id'], tx?: Prisma.TransactionClient): Promise<Channel | undefined>;
  findByMemberId(userId: User['id'], tx?: Prisma.TransactionClient): Promise<Channel[]>;
  save(channel: Channel, tx?: Prisma.TransactionClient): Promise<void>;
}
