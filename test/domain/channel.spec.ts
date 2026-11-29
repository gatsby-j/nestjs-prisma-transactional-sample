import { ConflictException } from '@nestjs/common';
import { Channel, ChannelRoleOptions } from '../../src/domain/channel';

function general() {
  return Channel.create({
    id: 'c1',
    name: 'general',
    members: [
      { userId: 'owner', role: ChannelRoleOptions.Owner },
      { userId: 'alice', role: ChannelRoleOptions.Member },
    ],
  });
}

describe('Channel', () => {
  it('メンバーを抜くと、その人だけ消えた新しいインスタンスを返す', () => {
    const channel = general().removeMember('alice');

    expect(channel.members.map((member) => member.userId)).toEqual(['owner']);
  });

  it('メンバーでなければ何もしない', () => {
    const channel = general();

    expect(channel.removeMember('nobody')).toBe(channel);
  });

  it('最後のオーナーは抜けられない', () => {
    expect(() => general().removeMember('owner')).toThrow(ConflictException);
  });

  it('オーナーが 2 人いれば片方は抜けられる', () => {
    const channel = Channel.create({
      id: 'c1',
      name: 'general',
      members: [
        { userId: 'owner1', role: ChannelRoleOptions.Owner },
        { userId: 'owner2', role: ChannelRoleOptions.Owner },
      ],
    }).removeMember('owner1');

    expect(channel.members.map((member) => member.userId)).toEqual(['owner2']);
  });
});
