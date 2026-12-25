## DB

- **DB は SQLite（Drizzle）。** 表の定義は `apps/api/src/db/schema/`、表のつながりは `apps/api/src/db/relations.ts`。
- **表を変えたら migration を作る**（`apps/api/src/db/schema/` を直す → `pnpm db:generate` → できた `apps/api/migrations/` を読んでコミット）。手元は次の `pnpm dev` で、公開先の DB は公開のコマンドで当たる。公開は、人に頼まれたときだけ流す。
- **表を置き換える（古い表を消して、別の名前の表を足す）ときは、「消す」と「足す」を別々に generate する。** 1 回に両方が入ると、AI が流すシェルでは `missing_hints`（終了コード 2）で止まる（出力にある `--hints` の形で答えて、1 回で済ませてもよい）。
- **手元の DB の中身は `pnpm db:studio`（Drizzle Studio）で見る。**
