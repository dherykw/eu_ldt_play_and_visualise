# Builder Stage
FROM node:20-alpine as builder
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy source code and config files
COPY . .

# Build the application
RUN npm run build

# Add a non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup && \
    chown -R appuser:appgroup /app
USER appuser

# Development command (keep the container running for development)
# CMD ["tail", "-f", "/dev/null"]

# # Production Stage
FROM node:20-alpine AS production
WORKDIR /app

# Copy the build output to replace the default nginx contents
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

# Expose port 80
EXPOSE 8080

# Start Nginx
# CMD ["npm", "start"]
CMD ["tail", "-f", "/dev/null"]
