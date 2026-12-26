# For trying Vmitr on your own computer with `docker compose up`. Built from the main folder, because the backend also uses shared/.
FROM node:22-alpine
WORKDIR /app
COPY backend/package.json backend/package-lock.json backend/
RUN cd backend && npm ci --no-audit --no-fund
COPY shared shared
COPY docker/backend.mjs docker/
COPY backend backend
WORKDIR /app/backend
EXPOSE 4000
CMD ["node", "../docker/backend.mjs"]
