import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  CHANNEL_REPOSITORY_TOKEN,
  ChannelRepositoryInterface,
} from '../../domain/channel.repository.interface';
import { User } from '../../domain/user';
import {
  USER_REPOSITORY_TOKEN,
  UserRepositoryInterface,
} from '../../domain/user.repository.interface';
import { PrismaService } from '../../infrastructure/prisma.service';

@Injectable()
export class UserWithdrawUseCase {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(USER_REPOSITORY_TOKEN) private readonly userRepository: UserRepositoryInterface,
    @Inject(CHANNEL_REPOSITORY_TOKEN)
    private readonly channelRepository: ChannelRepositoryInterface,
  ) {}

  async execute(id: User['id']): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const user = await this.userRepository.findById(id, tx);
      if (!user) {
        throw new NotFoundException('ユーザーが存在しません');
      }
      await this.userRepository.save(user.withdraw(), tx);

      const channels = await this.channelRepository.findByMemberId(user.id, tx);
      for (const channel of channels) {
        await this.channelRepository.save(channel.removeMember(user.id), tx);
      }
    });
  }
}
