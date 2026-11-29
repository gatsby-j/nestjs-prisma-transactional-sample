import { Controller, Delete, HttpCode, Param } from '@nestjs/common';
import { UserWithdrawUseCase } from '../../application/user/withdraw.use-case';
import { User } from '../../domain/user';

@Controller('users')
export class UserController {
  constructor(private readonly withdrawUseCase: UserWithdrawUseCase) {}

  @Delete(':id')
  @HttpCode(204)
  async withdraw(@Param('id') id: User['id']): Promise<void> {
    await this.withdrawUseCase.execute(id);
  }
}
