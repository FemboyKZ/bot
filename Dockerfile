
FROM node:26-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:26-alpine

RUN apk add --no-cache dumb-init sshpass openssh-client

WORKDIR /app
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .

RUN mkdir -p logs && chown node:node logs

# The image's own node user (uid 1000), the uid docker-compose runs as.
USER node

# The bot touches this file while connected to Discord and MongoDB.
HEALTHCHECK --interval=60s --timeout=5s --start-period=120s \
  CMD node -e "process.exit(Date.now() - require('fs').statSync('/tmp/bot-fkz-healthy').mtimeMs < 120000 ? 0 : 1)"

ENTRYPOINT ["dumb-init", "--"]

CMD ["node", "src/index.js"]
