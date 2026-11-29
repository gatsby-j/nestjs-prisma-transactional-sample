import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import {
  CHANNEL_REPOSITORY_TOKEN,
  ChannelRepositoryInterface,
} from '../../domain/channel.repository.interface';
import { User } from '../../domain/user';
import {
  USER_REPOSITORY_TOKEN,
  UserRepositoryInterface,
} from '../../domain/user.repository.interface';

@Injectable()
export class UserWithdrawUseCase {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN) private readonly userRepository: UserRepositoryInterface,
    @Inject(CHANNEL_REPOSITORY_TOKEN)
    private readonly channelRepository: ChannelRepositoryInterface,
  ) {}

  @Transactional()
  async execute(id: User['id']): Promise<void> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException('ユーザーが存在しません');
    }
    await this.userRepository.save(user.withdraw());

    const channels = await this.channelRepository.findByMemberId(user.id);
    for (const channel of channels) {
      await this.channelRepository.save(channel.removeMember(user.id));
    }
  }
}
