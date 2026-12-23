# Stage 1: Install dependencies
FROM node:22-alpine AS dependencies

WORKDIR /app

COPY package*.json ./
COPY apps/web/package.json ./apps/web/package.json

RUN npm ci


# Stage 2: Build backend
FROM dependencies AS backend-builder

COPY . .

RUN npm run build


# Stage 3: Build frontend
FROM dependencies AS frontend-builder

COPY . .

RUN npm run build:web


# Stage 4: Backend production dependencies
FROM node:22-alpine AS backend-production-dependencies

WORKDIR /app

COPY package*.json ./
COPY apps/web/package.json ./apps/web/package.json

RUN npm ci --omit=dev --workspaces=false \
    && npm cache clean --force


# Stage 5: Backend runtime
FROM node:22-alpine AS backend

WORKDIR /app

ENV NODE_ENV=production

COPY --from=backend-production-dependencies /app/node_modules ./node_modules
COPY --from=backend-production-dependencies /app/package.json ./package.json
COPY --from=backend-builder /app/dist ./dist

CMD ["node", "dist/apps/api/server.js"]


# Stage 6: Frontend runtime
FROM nginx:alpine AS frontend

COPY --from=frontend-builder /app/apps/web/dist /usr/share/nginx/html

COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
