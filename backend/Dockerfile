FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src
RUN mkdir -p /app/uploads && chown -R node:node /app/uploads
USER node

ENV NODE_ENV=production PORT=4000 UPLOAD_DIR=/app/uploads
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s CMD wget -qO- http://127.0.0.1:4000/api/health >/dev/null || exit 1
# Chạy migration rồi khởi động API
CMD ["sh", "-c", "npx prisma migrate deploy && node src/index.js"]
