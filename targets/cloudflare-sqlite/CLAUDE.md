## Cloudflare の DB（D1）

- **Cloudflare では D1 を使う。**
- **`db.transaction` を使わない。** D1 では使えない。
- **D1 は、1 つの文に渡せる値が 100 個まで。** 超えると `D1_ERROR: too many SQL variables` で落ちる（手元のテストの D1 でも同じ）。値の数は、列の数（既定値の列は数えない）× 行数。まとめて入れる（`insert().values([...])`）ときと、大きな `IN`（`inArray`・`where: { id: { in: [...] } }`）は、100 に収まるように分けて流す（見本のメモなら、1 行 3 個なので 33 行まで入り、34 行で落ちる。`IN` は 100 個まで入り、101 個で落ちる）。
- **公開した D1 には、公開（`pnpm deploy:cf`、サーバだけなら `pnpm --filter @app/api run deploy`）が migration を当てる。**
- **親の表を作り直す migration は、そのまま当てない。** D1 では、`DROP TABLE` が子の表の行まで消す。新しい表を別の名前で作って写し、子から先に落としてから名前を付け替える形に書き直し、公開の前に手元で行が残ることを確かめる（公開が migration を自動で当てる）。
- **サーバのテストの D1 は、`apps/api/tests/env.ts` が `miniflare` で起こす、メモリ上の D1。** 手元の D1（`apps/api/.cloudflare/state`）には触らず、`apps/api/migrations` を当ててからテストを流す。`miniflare` の版は `@cloudflare/vite-plugin` が使うものに揃える（beta なので、worker に渡す最小のスクリプトは `legacy.serviceWorkerScript` に書く）。
