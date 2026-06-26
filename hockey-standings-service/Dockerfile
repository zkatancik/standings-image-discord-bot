FROM node:22-bookworm-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

COPY package*.json ./

RUN npm ci --omit=dev \
  && npx playwright install --with-deps chromium \
  && mkdir -p /data \
  && chmod -R 755 /ms-playwright \
  && chown -R node:node /app /data

COPY src ./src

USER node

EXPOSE 8080

CMD ["node", "src/server.js"]
