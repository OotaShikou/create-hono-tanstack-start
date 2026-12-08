## DB

DB は SQLite で、[Drizzle](https://orm.drizzle.team/) で読み書きします。

### 表を変えたとき

1. `apps/api/src/db/schema/` を直します
2. `pnpm db:generate` で、`apps/api/migrations/` に migration ができます。中身を読んで、コミットします
3. 手元と公開先の DB に当てる方法は、公開先の節に書いてあります

**列を置き換える**（名前を変える・消して足す）と、`pnpm db:generate` は、名前を変えたのか、消して足したのかを聞きます。端末につながっていない（AI のシェルなど）と、聞かずに `missing_hints` と出て、終了コード 2 で止まります（端末での聞かれ方は、確かめていません）。止まったときは、出力にある形で答えを `--hints` に渡して、流し直します（`pnpm db:generate --hints '<JSON の配列>'`）。名前は、DB の列の名前（`text('created_by')` なら `created_by`）で、スキーマ名は `public` と書きます。

- 名前を変えたとき（`notes` の `body` を `content` にする例）: `--hints '[{"type":"rename","kind":"column","from":["public","notes","body"],"to":["public","notes","content"]}]'`。migration は `ALTER TABLE notes RENAME COLUMN body TO content` で、列の中身は残ります
- 消して足したとき: `--hints '[{"type":"create","kind":"column","entity":["public","notes","content"]}]'`。migration は `ADD` と `DROP COLUMN` で、古い列の中身は消えます

**行のある表に `NOT NULL` の列を足す**ときは、`pnpm db:generate` が出した migration の SQL に、手で `DEFAULT` を足します（`ALTER TABLE notes ADD priority text NOT NULL DEFAULT 'normal';`）。出したままだと、SQLite は `Cannot add a NOT NULL column with default value NULL` で落ちます。`DEFAULT` は、migration の SQL にだけ付け、`apps/api/src/db/schema/` には書きません（スキーマに書くと、値を渡し忘れても、型が通ってしまうためです）。SQL だけを直しても、`pnpm db:generate` はもう一度流すと「No schema changes」になります。
