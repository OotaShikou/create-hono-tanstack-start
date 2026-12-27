# AGENTS.md

pnpm モノレポ。コードを触る前に、`docs/rules.md` の「どこでも」と、触る所の節を読む（画面なら「画面（`apps/web`）」「画面の共通の部品」「AI っぽい見た目を、避ける」）。手順は README.md。

- `apps/api` … サーバ（Hono + Drizzle）
- `apps/web` … 画面（TanStack Start + Tailwind v4 + shadcn/ui）
- `apps/mobile` … スマホ（Expo）
- `packages/rpc` … サーバを呼ぶフック
- `packages/i18n` … 画面の文言（ja / en）

## 決まり

- **作るものを頼まれたら、まず `pnpm g plan "<何を作るか>"`、次に `docs/playbook.md` の順に。**
- **画面は、サーバを `@app/rpc` のフックからだけ呼ぶ。** 型は Hono RPC の推論に任せる。
- **DB に触るのは `apps/api/src/models/` だけ。** API は model → resource → route の 3 層。
- **ログインが要るルートは `requireUser` を通す。** ほかの人のデータは、あることを知らせずに 404。
- **新しい機能は、見本のメモ（`notes`）と同じ形で。**
- **CRUD は、まず `pnpm g crud`。**
- **単体テストは書かない。**
- **動きを足す・変えたら、E2E（`e2e/web/`）を足す・直して `pnpm e2e:web` を通す。**
- **終える前に `pnpm check` を通す。** ESLint に止められたら、決まりを切らずに直す。
