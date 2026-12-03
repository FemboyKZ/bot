
FROM node:26-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:26-alpine

RUN apk add --no-cache dumb-init sshpass openssh-client
RUN addgroup -g 1010 -S nodejs && \
    adduser -S nodejs -u 1010

WORKDIR /app
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --chown=nodejs:nodejs . .

RUN mkdir -p logs && chown nodejs:nodejs logs

USER nodejs

# The bot touches this file while connected to Discord and MongoDB.
HEALTHCHECK --interval=60s --timeout=5s --start-period=120s \
  CMD node -e "process.exit(Date.now() - require('fs').statSync('/tmp/bot-fkz-healthy').mtimeMs < 120000 ? 0 : 1)"

ENTRYPOINT ["dumb-init", "--"]

CMD ["node", "src/index.js"]
