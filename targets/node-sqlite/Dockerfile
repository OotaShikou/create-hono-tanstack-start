FROM node:26-slim AS build
RUN npm install -g corepack && corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build:node
RUN pnpm --filter @app/server --config.inject-workspace-packages=true deploy --prod /deploy

FROM node:26-slim
WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY --from=build /app/apps/server/dist/node ./
COPY --from=build /deploy/node_modules ./node_modules
ENV DATABASE_URL=file:/data/app.db PORT=3000 NODE_ENV=production
EXPOSE 3000
USER node
CMD ["node", "node.mjs"]
