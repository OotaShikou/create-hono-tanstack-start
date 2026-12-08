**Node.js のサーバでの DB**: 何も設定しなければ、SQLite のファイル（リポジトリの一番上の `data/app.db`）を使います。`pnpm dev` も `pnpm start` も、同じファイルです（git には入りません）。サーバは、起動のたびに migration を当ててから待ち受けます。

- 手元の `pnpm dev` は、migration を当ててから、API を起こします。手で当てるなら `pnpm db:migrate` です。`data` フォルダを消すと、まっさらに戻ります
- 中を見たいときは `pnpm db:studio` を流します（migration を当ててから、[Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview) が起きます。`pnpm dev` を動かしたままでも流せます）。案内に出る `https://local.drizzle.studio` をブラウザで開くと、表と行を見たり直したりできます（別の番号にするなら `pnpm db:studio --port <番号>`）。ブラウザに「ローカルネットワークへのアクセス」が止められていると画面に出たときは、その案内に従って許可します
- `DATABASE_URL` を `file:<パス>` にすると、`pnpm start` と Docker のイメージが使うファイルの場所を変えられます。`libsql://…` にすると、遠くの libSQL（[Turso](https://turso.tech/) など）につなぎます（認証の値は `DATABASE_AUTH_TOKEN`）。`pnpm dev` と `pnpm db:studio` は `DATABASE_URL` を読まず、いつも `data/app.db` を使います（手元の開発で、公開先の DB を壊さないためです）
- イメージの中では、DB のファイルは `/data/app.db` です。消えないように、ボリュームをつなぎます: `docker run -p 3000:3000 -v my-app-data:/data -e BETTER_AUTH_SECRET=<秘密の値> -e BETTER_AUTH_URL=<公開した URL> my-app`
- ファイルの DB は、サーバを 1 台で動かすときの形です。複数台に増やすときは、遠くの libSQL にします
- `pnpm test` は、メモリ上の SQLite（`:memory:`。`apps/api/tests/env.ts` が起こします）に migration を当ててから、`apps/api/tests/` のテストを流します。`data/app.db` にも `DATABASE_URL` にも触りません
