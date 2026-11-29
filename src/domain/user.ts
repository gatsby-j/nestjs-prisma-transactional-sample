import { BadRequestException, ConflictException } from '@nestjs/common';

export const UserStatusOptions = {
  Active: 'active',
  Withdrawn: 'withdrawn',
} as const;

export type UserStatusOptions = (typeof UserStatusOptions)[keyof typeof UserStatusOptions];

export interface UserInterface {
  id: string;
  name: string;
  status: UserStatusOptions;
}

export class User {
  readonly id: string;
  readonly name: string;
  readonly status: UserStatusOptions;

  private constructor({ id, name, status }: UserInterface) {
    this.id = id;
    this.name = name;
    this.status = status;
  }

  static create(input: Omit<UserInterface, 'status'>): User {
    if (!input.id) throw new BadRequestException('IDは必須です');
    if (!input.name) throw new BadRequestException('名前は必須です');

    return new User({ ...input, status: UserStatusOptions.Active });
  }

  static reconstruct(input: UserInterface): User {
    return new User(input);
  }

  withdraw(): User {
    if (this.status === UserStatusOptions.Withdrawn) {
      throw new ConflictException('already withdrawn');
    }
    return new User({ ...this.toPlain(), status: UserStatusOptions.Withdrawn });
  }

  toPlain(): UserInterface {
    return { id: this.id, name: this.name, status: this.status };
  }
}
