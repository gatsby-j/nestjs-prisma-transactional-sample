import { BadRequestException, ConflictException } from '@nestjs/common';
import { User } from './user';

export const ChannelRoleOptions = {
  Owner: 'owner',
  Member: 'member',
} as const;

export type ChannelRoleOptions = (typeof ChannelRoleOptions)[keyof typeof ChannelRoleOptions];

export interface ChannelMemberInterface {
  userId: User['id'];
  role: ChannelRoleOptions;
}

export interface ChannelInterface {
  id: string;
  name: string;
  members: ChannelMemberInterface[];
}

export class Channel {
  readonly id: string;
  readonly name: string;
  readonly members: readonly ChannelMemberInterface[];

  private constructor({ id, name, members }: ChannelInterface) {
    this.id = id;
    this.name = name;
    this.members = [...members];
  }

  static create(input: ChannelInterface): Channel {
    if (!input.id) throw new BadRequestException('IDは必須です');
    if (!input.name) throw new BadRequestException('名前は必須です');
    if (!input.members.some((member) => member.role === ChannelRoleOptions.Owner)) {
      throw new BadRequestException('オーナーは1人以上必要です');
    }

    return new Channel(input);
  }

  static reconstruct(input: ChannelInterface): Channel {
    return new Channel(input);
  }

  removeMember(userId: User['id']): Channel {
    const target = this.members.find((member) => member.userId === userId);
    if (!target) {
      return this;
    }
    const owners = this.members.filter((member) => member.role === ChannelRoleOptions.Owner);
    if (target.role === ChannelRoleOptions.Owner && owners.length === 1) {
      throw new ConflictException('last owner cannot leave');
    }
    return new Channel({
      ...this.toPlain(),
      members: this.members.filter((member) => member.userId !== userId),
    });
  }

  toPlain(): ChannelInterface {
    return {
      id: this.id,
      name: this.name,
      members: this.members.map((member) => ({ ...member })),
    };
  }
}
