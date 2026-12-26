# For trying Vmitr on your own computer with `docker compose up`. The live site does not use this file.
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# These two are built into the website; both stay inside the container
ENV NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9999 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local NEXT_TELEMETRY_DISABLED=1
RUN npx next build
EXPOSE 3000
CMD ["node", "docker/start.mjs"]
