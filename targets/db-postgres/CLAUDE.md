## DB

- **DB は PostgreSQL（Drizzle + `pg`）。** 表の定義は `apps/api/src/db/schema/`、表のつながりは `apps/api/src/db/relations.ts`。接続を作るのは `apps/api/src/db/index.ts` の `connect` だけ。
- **表を変えたら migration を作る。** `apps/api/src/db/schema/` を直す → `pnpm db:generate` → できた `apps/api/migrations/` を読んでコミットする。手元は次の `pnpm dev` で当たる。公開先の DB には、公開のコマンドが当てる（公開先の節を見る）。公開は、人に頼まれたときだけ流す。
- **表を置き換える（古い表を消して、別の名前の表を足す）ときは、「消す」と「足す」を別々に generate する。** 1 つの generate に両方が入ると、`drizzle-kit` が「作ったのか、名前を変えたのか」を聞く。AI が流すシェルでは、聞かずに `missing_hints` と出て、終了コード 2 で止まる。古い表を消して `pnpm db:generate`、次に新しい表を足して `pnpm db:generate` と流す（出力にある `--hints` の形で答えて、1 回で済ませてもよい）。
- **手元の DB は PGlite。** `pnpm dev` が起こす。データは `apps/api/.data`。中身は、`pnpm dev` を動かしたまま `pnpm db:studio`（Drizzle Studio）で見る。
- **サーバのテストの DB は、`apps/api/tests/env.ts` が起こす、メモリ上の PGlite。** `pnpm test` は `DATABASE_URL` も手元の DB（`apps/api/.data`）も使わず、Docker も要らない。アプリと同じ `connect` で PGlite のソケットにつなぎ、`apps/api/migrations` を当ててからテストを流す。
