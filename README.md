# nestjs-prisma-transactional-sample

NestJS + Prisma で、1 つのユースケースから複数の集約を更新するときに、
トランザクションを引数で引き回さずに整合性を取るサンプルです。

Slack のようなチャットツールの「ユーザーの退会」を例に、
`User` と `Channel` の 2 つの集約を 1 つのトランザクションで更新します。

実装は 3 段階で進め、同じ API テストを全部に当てます。

1. トランザクションなし
2. Prisma のトランザクションクライアントを引数で引き回す
3. `@nestjs-cls/transactional` の `@Transactional()` に任せる

（構成と動かし方は実装に合わせて追記します）
