# Builder Stage
FROM node:20-alpine AS builder
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy source code and config files
COPY . .

# Build the application
RUN npm cache clean --force
RUN npm run build

# Development command (keep the container running for development)
# CMD ["tail", "-f", "/dev/null"]

# # Production Stage
FROM nginxinc/nginx-unprivileged:stable-alpine AS production
WORKDIR /usr/share/nginx/html

# Copy the build output to replace the default nginx contents
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy the custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 8080
EXPOSE 8080

# Command to start Nginx (already configured in the base image)
# CMD ["nginx", "-g", "daemon off;"]
