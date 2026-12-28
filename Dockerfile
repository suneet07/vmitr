# The website, for trying Vmitr on your own computer with `docker compose up`. The live site does not use this file.
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# These two are built into the website; the address is only known inside Docker
ENV NEXT_PUBLIC_SUPABASE_URL=http://backend:9999 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local NEXT_TELEMETRY_DISABLED=1
# Says on every member page that the details are made up
ENV TEST_COPY=1
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
