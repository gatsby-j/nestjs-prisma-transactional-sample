# nestjs-prisma-transactional-sample

[![test](https://github.com/gatsby-j/nestjs-prisma-transactional-sample/actions/workflows/test.yml/badge.svg)](https://github.com/gatsby-j/nestjs-prisma-transactional-sample/actions/workflows/test.yml)

NestJS + Prisma で、1 つのユースケースから 2 つの集約を更新するときに、
Prisma のトランザクションクライアント `tx` を引数で引き回す書き方から、
`@nestjs-cls/transactional` の `@Transactional()` に置き換えるサンプルです。

トランザクションの無いユースケースに API テストを書いて赤にし、`tx` の引き回しで緑にしてから、
同じテストを緑のまま `@Transactional()` に置き換える、という順でコミットを積んでいます。

解説記事はこちらです。

https://zenn.dev/jay_gatsby/articles/c237e520809158

## 例題

Slack のようなチャットツールの「ユーザーの退会」`DELETE /users/:id` です。

| 集約      | ルール                                                      |
| --------- | ----------------------------------------------------------- |
| `User`    | 退会済みのユーザーをもう一度退会させることはできない（409） |
| `Channel` | 最後のオーナーはチャンネルから抜けられない（409）           |

退会は「ユーザーを退会済みにする」と「所属している全チャンネルから抜ける」の 2 つの書き込みで、
途中で 409 になったら先に書いた分も戻る必要があります。

## 読む順番

| 段階                                                              | 見る場所                                                                   |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 集約と repository interface                                       | [`src/domain/`](src/domain/)                                               |
| ユースケースをトランザクション無しで実装する                      | [825f94b](../../commit/825f94b)                                            |
| API テストを 5 ケース書く。この時点では 2 ケース落ちる（CI も赤） | [122a827](../../commit/122a827)                                            |
| `$transaction` を開いて `tx` を引数で引き回す。テストが緑になる   | [0e8cf55](../../commit/0e8cf55)                                            |
| `@Transactional()` に置き換える。同じテストが緑のまま             | [e3a3280](../../commit/e3a3280)                                            |
| 404 のケースを足して 6 ケースに                                   | [`test/api/withdraw-user.api.spec.ts`](test/api/withdraw-user.api.spec.ts) |

置き換え後のコードは `main` です。

- 配線: [`src/app.module.ts`](src/app.module.ts)
- ユースケース: [`src/application/user/withdraw.use-case.ts`](src/application/user/withdraw.use-case.ts)
- repository: [`src/infrastructure/user.repository.ts`](src/infrastructure/user.repository.ts)、[`src/infrastructure/channel.repository.ts`](src/infrastructure/channel.repository.ts)

## 構成

```text
src/
  domain/          集約と repository の interface。Prisma を知らない
  application/     ユースケース。@Transactional() はここに付ける
  infrastructure/  repository の Prisma 実装と PrismaService
  presentation/    controller
  modules/         NestJS のモジュール（DI の配線）
test/
  domain/          集約の単体テスト
  api/             AppModule を起こして HTTP で叩く API テスト（実 DB）
```

## 動かし方

Node.js 24 と PostgreSQL 16 を使っています。

```sh
npm ci
npm run prisma:generate
npm run typecheck
npm run lint
npm test          # 単体テスト
npm run test:api  # API テスト（実 DB）
```

API テストは jest の globalSetup で Postgres を用意します。

- Docker がある環境では Testcontainers が `postgres:16-alpine` を起動します。設定は不要です
- Docker が無い環境では `.env` に `TEST_DATABASE_URL` を書くと、その Postgres に `prisma db push` してテストを流します（`.env.example` 参照）

GitHub Actions でも同じ 6 ケースを回しています（[`.github/workflows/test.yml`](.github/workflows/test.yml)）。

## 意図して省いているもの

- 認証・認可、入力のバリデーション
- domain 用の例外クラス。NestJS の `ConflictException` / `NotFoundException` を直接投げています
- migration。デプロイしないので `prisma db push` だけです
- 同じチャンネルを同時に更新する競合の制御。`ChannelRepository.save` はメンバーを削除して入れ直す形で、楽観ロックはありません
- `@Transactional()` の伝播（Propagation）の設定
