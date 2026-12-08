FROM node:26-slim AS build
RUN npm install -g corepack && corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build:node

FROM node:26-slim
WORKDIR /app
COPY --from=build /app/apps/server/dist/node ./
ENV PORT=3000 NODE_ENV=production
EXPOSE 3000
USER node
CMD ["node", "node.mjs"]
