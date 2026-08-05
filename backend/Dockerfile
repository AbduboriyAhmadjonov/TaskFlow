FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:20-alpine

ENV NODE_ENV=production

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist

# node:alpine ships an unprivileged `node` user (uid 1000); nothing here needs
# root at runtime.
RUN chown -R node:node /app
USER node

EXPOSE 8000

CMD ["node", "dist/main.js"]
