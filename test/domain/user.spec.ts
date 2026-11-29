import { ConflictException } from '@nestjs/common';
import { User, UserStatusOptions } from '../../src/domain/user';

describe('User', () => {
  it('create すると在籍状態で始まる', () => {
    const user = User.create({ id: 'u1', name: 'alice' });

    expect(user.status).toBe(UserStatusOptions.Active);
  });

  it('withdraw すると退会済みの新しいインスタンスを返し、元は変わらない', () => {
    const user = User.create({ id: 'u1', name: 'alice' });

    const withdrawn = user.withdraw();

    expect(withdrawn.status).toBe(UserStatusOptions.Withdrawn);
    expect(user.status).toBe(UserStatusOptions.Active);
  });

  it('退会済みのユーザーはもう一度退会できない', () => {
    const user = User.reconstruct({ id: 'u1', name: 'alice', status: UserStatusOptions.Withdrawn });

    expect(() => user.withdraw()).toThrow(ConflictException);
  });
});
