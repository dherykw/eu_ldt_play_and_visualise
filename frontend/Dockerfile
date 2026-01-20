# Builder Stage
FROM node:22-alpine AS builder
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install
RUN npx update-browserslist-db@latest

# Copy source code and config files
COPY . .

# Build the application
RUN npm cache clean --force
RUN npm run build

# Production Stage
FROM nginx:stable-alpine AS production
WORKDIR /usr/share/nginx/html

# Copy the build output to replace the default nginx contents
COPY --from=builder /app/dist /usr/share/nginx/html

# Fix permissions for all files so nginx can read them
RUN find /usr/share/nginx/html -type f -exec chmod 644 {} \; && \
    find /usr/share/nginx/html -type d -exec chmod 755 {} \;

# Copy the custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 8080
EXPOSE 8080

# CMD is already in base image - nginx starts automatically