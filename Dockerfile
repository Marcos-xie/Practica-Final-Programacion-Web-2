FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .

FROM node:20-alpine
WORKDIR /app
RUN addgroup -g 1001 -S nodejs && adduser -S nodeuser -u 1001
COPY --from=builder /app .
RUN mkdir -p uploads && chown -R nodeuser:nodejs /app
USER nodeuser
EXPOSE 3000
CMD ["node", "src/index.js"]
