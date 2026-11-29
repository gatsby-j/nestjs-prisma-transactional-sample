import { Module } from '@nestjs/common';
import { UserWithdrawUseCase } from '../application/user/withdraw.use-case';
import { CHANNEL_REPOSITORY_TOKEN } from '../domain/channel.repository.interface';
import { USER_REPOSITORY_TOKEN } from '../domain/user.repository.interface';
import { ChannelRepository } from '../infrastructure/channel.repository';
import { UserRepository } from '../infrastructure/user.repository';
import { UserController } from '../presentation/controller/user.controller';

@Module({
  controllers: [UserController],
  providers: [
    UserWithdrawUseCase,
    { provide: USER_REPOSITORY_TOKEN, useClass: UserRepository },
    { provide: CHANNEL_REPOSITORY_TOKEN, useClass: ChannelRepository },
  ],
})
export class UserModule {}
