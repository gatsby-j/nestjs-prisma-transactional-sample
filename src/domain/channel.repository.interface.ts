import { Channel } from './channel';
import { User } from './user';

export const CHANNEL_REPOSITORY_TOKEN = 'ChannelRepository';

export interface ChannelRepositoryInterface {
  findById(id: Channel['id']): Promise<Channel | undefined>;
  findByMemberId(userId: User['id']): Promise<Channel[]>;
  save(channel: Channel): Promise<void>;
}
