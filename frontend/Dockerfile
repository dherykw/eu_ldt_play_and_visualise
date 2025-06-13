# Builder Stage
FROM node:20-alpine AS builder
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy source code and config files
COPY . .

# Build the application
RUN npm run build

# Development command (keep the container running for development)
# CMD ["tail", "-f", "/dev/null"]

# # Production Stage
FROM node:20-alpine AS production
WORKDIR /app
RUN npm install -g serve

# Add a non-root user
RUN apk update && apk add --no-cache shadow && \
    addgroup -S appgroup && adduser -S appuser -G appgroup && \
    chown -R appuser:appgroup /app
USER appuser

# Copy the build output to replace the default nginx contents
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./

# Expose port 80
EXPOSE 8080

# Start
CMD ["npm", "start"]
# CMD ["tail", "-f", "/dev/null"]
