## Cloudflare の DB（D1）

- **Cloudflare では D1 を使う。** `db.transaction` は D1 では使えないので、使わない。
- **D1 は、1 つの文に渡せる値が 100 個まで**（超えると `D1_ERROR: too many SQL variables`）。値の数は、列の数（既定値の列は数えない）× 行数。まとめて入れる（`insert().values([...])`）ときと、大きな `IN`（`inArray`・`where: { id: { in: [...] } }`）は、100 に収まるように分けて流す（見本のメモは 1 行 3 個なので、33 行まで）。
- **公開した D1 には、公開（`pnpm deploy:cf`、サーバだけなら `pnpm --filter @app/api run deploy`）が migration を当てる。**
- **親の表を作り直す migration は、そのまま当てない。** D1 では、`DROP TABLE` が子の表の行まで消す。新しい表を別の名前で作って写し、子から先に落としてから名前を付け替える形に書き直し、公開の前に手元で行が残ることを確かめる（公開が migration を自動で当てる）。

## サーバを起こさずに確かめる

`hono` コマンド（`@hono/cli`）で、サーバを起こさずに API を確かめる（リポジトリの一番上で流す。`pnpm dev` と同じ手元の D1 と `apps/api/.dev.vars` を使う）。

```bash
pnpm --filter @app/api dev:env && pnpm --filter @app/api db:migrate:local
pnpm --filter @app/api exec hono routes --plain
pnpm --filter @app/api exec hono request /api/health --compact
```

ログインした流れは、`hono batch` で 1 回に流す（Cookie を引き継ぐ。`/api/auth/*` への POST には `-H 'origin: http://localhost:3000'` が要る。`http://localhost:` で始まれば、番号は何でもよい）。流れの例と、つまずく所は README の「サーバを起こさずに確かめる」。`hono diff` は、このテンプレートでは動かない（`vite is not installed in this project` と出るが、入れ直さない）。
