# Build from repo root:
#   docker build -f site/frontend/Dockerfile -t sva-web:prod .
FROM node:22-alpine AS deps
WORKDIR /repo
# file:../.. in package.json -> monorepo root package.json
COPY package.json ./
COPY site/frontend/package.json site/frontend/package-lock.json ./site/frontend/
WORKDIR /repo/site/frontend
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /repo
COPY --from=deps /repo/site/frontend/node_modules ./site/frontend/node_modules
COPY package.json ./
COPY site/frontend ./site/frontend
COPY documentation ./documentation
WORKDIR /repo/site/frontend
ARG NEXT_PUBLIC_API_URL=http://localhost:8000
ARG NEXT_PUBLIC_YM_COUNTER_ID=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_YM_COUNTER_ID=$NEXT_PUBLIC_YM_COUNTER_ID
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder /repo/site/frontend/public ./public
COPY --from=builder --chown=nextjs:nodejs /repo/site/frontend/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /repo/site/frontend/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
