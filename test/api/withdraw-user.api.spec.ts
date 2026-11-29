import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/infrastructure/prisma.service';

describe('DELETE /users/:id', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await prisma.channelMember.deleteMany();
    await prisma.channel.deleteMany();
    await prisma.user.deleteMany();
  });

  it('退会すると退会済みになり、所属チャンネルからも消える', async () => {
    await prisma.user.createMany({
      data: [
        { id: 'user', name: 'user', status: 'active' },
        { id: 'other', name: 'other', status: 'active' },
      ],
    });
    await prisma.channel.create({
      data: {
        id: 'ch-1',
        name: 'ch-1',
        members: {
          create: [
            { userId: 'other', role: 'owner' },
            { userId: 'user', role: 'member' },
          ],
        },
      },
    });
    await prisma.channel.create({
      data: {
        id: 'ch-2',
        name: 'ch-2',
        members: {
          create: [
            { userId: 'other', role: 'owner' },
            { userId: 'user', role: 'member' },
          ],
        },
      },
    });

    await request(app.getHttpServer() as App)
      .delete('/users/user')
      .expect(204);

    expect(await prisma.user.findUniqueOrThrow({ where: { id: 'user' } })).toMatchObject({
      status: 'withdrawn',
    });
    expect(await prisma.channelMember.findMany({ where: { userId: 'user' } })).toEqual([]);
  });

  it('存在しないユーザーを退会させると 404 になる', async () => {
    await request(app.getHttpServer() as App)
      .delete('/users/nobody')
      .expect(404);
  });

  it('退会済みのユーザーをもう一度退会させると 409 になり、何も変わらない', async () => {
    await prisma.user.create({ data: { id: 'user', name: 'user', status: 'withdrawn' } });

    await request(app.getHttpServer() as App)
      .delete('/users/user')
      .expect(409);

    expect(await prisma.user.findUniqueOrThrow({ where: { id: 'user' } })).toMatchObject({
      status: 'withdrawn',
    });
  });

  it('最後のオーナーだったチャンネルがあると 409 になり、先に保存した退会も 1 つ目のチャンネルからの削除も戻る', async () => {
    await prisma.user.createMany({
      data: [
        { id: 'user', name: 'user', status: 'active' },
        { id: 'other', name: 'other', status: 'active' },
      ],
    });
    await prisma.channel.create({
      data: {
        id: 'ch-1',
        name: 'ch-1',
        members: {
          create: [
            { userId: 'other', role: 'owner' },
            { userId: 'user', role: 'member' },
          ],
        },
      },
    });
    await prisma.channel.create({
      data: {
        id: 'ch-2',
        name: 'ch-2',
        members: {
          create: [
            { userId: 'user', role: 'owner' },
            { userId: 'other', role: 'member' },
          ],
        },
      },
    });

    await request(app.getHttpServer() as App)
      .delete('/users/user')
      .expect(409);

    expect(await prisma.user.findUniqueOrThrow({ where: { id: 'user' } })).toMatchObject({
      status: 'active',
    });
    expect(
      await prisma.channelMember.findMany({
        where: { userId: 'user' },
        select: { channelId: true },
        orderBy: { channelId: 'asc' },
      }),
    ).toEqual([{ channelId: 'ch-1' }, { channelId: 'ch-2' }]);
  });

  it('2 人続けて退会させると、両方とも確定する', async () => {
    await prisma.user.createMany({
      data: [
        { id: 'first', name: 'first', status: 'active' },
        { id: 'second', name: 'second', status: 'active' },
        { id: 'other', name: 'other', status: 'active' },
      ],
    });
    await prisma.channel.create({
      data: {
        id: 'ch-1',
        name: 'ch-1',
        members: {
          create: [
            { userId: 'other', role: 'owner' },
            { userId: 'first', role: 'member' },
            { userId: 'second', role: 'member' },
          ],
        },
      },
    });

    await request(app.getHttpServer() as App)
      .delete('/users/first')
      .expect(204);
    await request(app.getHttpServer() as App)
      .delete('/users/second')
      .expect(204);

    expect(
      await prisma.user.findMany({
        where: { id: { in: ['first', 'second'] } },
        select: { id: true, status: true },
        orderBy: { id: 'asc' },
      }),
    ).toEqual([
      { id: 'first', status: 'withdrawn' },
      { id: 'second', status: 'withdrawn' },
    ]);
    expect(
      await prisma.channelMember.findMany({
        where: { channelId: 'ch-1' },
        select: { userId: true },
      }),
    ).toEqual([{ userId: 'other' }]);
  });

  it('並行に 2 人退会させ、片方だけ 409 になっても、もう片方は確定する', async () => {
    await prisma.user.createMany({
      data: [
        { id: 'ok', name: 'ok', status: 'active' },
        { id: 'ng', name: 'ng', status: 'active' },
        { id: 'other', name: 'other', status: 'active' },
      ],
    });
    await prisma.channel.create({
      data: {
        id: 'ch-1',
        name: 'ch-1',
        members: {
          create: [
            { userId: 'other', role: 'owner' },
            { userId: 'ok', role: 'member' },
          ],
        },
      },
    });
    await prisma.channel.create({
      data: {
        id: 'ch-2',
        name: 'ch-2',
        members: {
          create: [
            { userId: 'other', role: 'owner' },
            { userId: 'ng', role: 'member' },
          ],
        },
      },
    });
    await prisma.channel.create({
      data: {
        id: 'ch-3',
        name: 'ch-3',
        members: {
          create: [
            { userId: 'ng', role: 'owner' },
            { userId: 'other', role: 'member' },
          ],
        },
      },
    });

    const [okResponse, ngResponse] = await Promise.all([
      request(app.getHttpServer() as App).delete('/users/ok'),
      request(app.getHttpServer() as App).delete('/users/ng'),
    ]);

    expect(okResponse.status).toBe(204);
    expect(ngResponse.status).toBe(409);
    expect(await prisma.user.findUniqueOrThrow({ where: { id: 'ok' } })).toMatchObject({
      status: 'withdrawn',
    });
    expect(await prisma.channelMember.findMany({ where: { userId: 'ok' } })).toEqual([]);
    expect(await prisma.user.findUniqueOrThrow({ where: { id: 'ng' } })).toMatchObject({
      status: 'active',
    });
    expect(
      await prisma.channelMember.findMany({
        where: { userId: 'ng' },
        select: { channelId: true },
        orderBy: { channelId: 'asc' },
      }),
    ).toEqual([{ channelId: 'ch-2' }, { channelId: 'ch-3' }]);
  });
});
