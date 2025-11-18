# Builder Stage
FROM node:22-slim AS builder
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install
# RUN npm ci --omit=dev # The `npm ci` command can only install with an existing package-lock.json

# Copy source code and tsconfig
COPY tsconfig.json ./
COPY vitest.config.ts ./
COPY src/ ./src

# Build the application and validate output
RUN npm run build

# Production Stage
FROM ubuntu:22.04 AS production

# Add environment variables
ENV NODE_ENV=production
ENV APP_NAME='EU LDT Play and Visualise'
ENV APP_VERSION='0.0.1'
ENV SERVICE_NAME='Play and Visualise Backend'
ENV CORS_ORIGINS=*
ENV DISK_THRESHOLD=10
ENV CPU_THRESHOLD=90
ENV MEMORY_THRESHOLD=80
ENV PORT=3000
ENV DB_DIALECT='postgres'
ENV DB_PORT=5432

RUN apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates curl gnupg && \
    \
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && \
    apt-get install -y nodejs && \
    \
    apt-get install -y --no-install-recommends \
        libcurl4 \
        libegl1 \
        libgl1 \
        libglx0 \
        libicu-dev \
        libjpeg-turbo8 \
        libopengl0 \
        libpng16-16 \
        libuv1-dev \
        libwebp-dev \
        xvfb \
        fonts-liberation \
        fontconfig \
    && \
    fc-cache -f -v && \
    adduser --system --group node && \
    \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy files and change ownership to node BEFORE switching user
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/package*.json ./

RUN mkdir -p /app/dist/plugins/logging/logs && \
    chown -R node:node /app && \
    touch /app/api_documentation.yml && \
    chown node:node /app/api_documentation.yml

USER node

EXPOSE 3000

# Start the app
CMD xvfb-run --auto-servernum --server-args="-screen 0 1024x768x24" npm start
