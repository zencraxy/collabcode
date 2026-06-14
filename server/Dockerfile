# Phase 1: Install dependencies and copy source files
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .

# Phase 2: Create execution runtime image
FROM node:18-alpine
WORKDIR /app
COPY --from=builder /app /app

# Expose backend Socket.io port
EXPOSE 5000

# Run Express/Socket server
CMD ["npm", "start"]
