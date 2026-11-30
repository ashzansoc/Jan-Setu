# JANSETU API — Hono server that holds the Sarvam/ElevenLabs keys.
# The app (APK/IPA) talks to this over HTTPS; no key ships in the bundle.
FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY server ./server
COPY src ./src
COPY data ./data

ENV NODE_ENV=production
ENV PORT=8787
EXPOSE 8787

# tsx runs the TypeScript server directly (no build step for server/).
CMD ["npx", "tsx", "server/index.ts"]