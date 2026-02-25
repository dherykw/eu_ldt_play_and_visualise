ARG NODE_VERSION=22.14.0

# Builder Stage - Using Ubuntu base to match production
FROM ubuntu:24.04 AS builder
ARG NODE_VERSION

# Add environment variables for unit tests in the pipeline
ENV DB_DIALECT=postgres

# Install Node.js and build dependencies with matching ICU version
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        gnupg \
        xz-utils \
        python3 \
        make \
        g++ \
        build-essential \
        libicu-dev \
        fontconfig \
        fonts-liberation \
        libcurl4 \
        libegl1 \
        libgl1 \
        libglx0 \
        libicu74 \
        libjpeg-turbo8 \
        libopengl0 \
        libpng16-16t64 \
        libuv1-dev \
        libwebp-dev \
        xvfb \
    && \
    ARCH="$(dpkg --print-architecture)" && \
    NODE_ARCH="x64" && \
    if [ "$ARCH" = "arm64" ]; then NODE_ARCH="arm64"; fi && \
    curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-${NODE_ARCH}.tar.xz" -o nodejs.tar.xz && \
    tar -xJf nodejs.tar.xz -C /usr/local --strip-components=1 --no-same-owner && \
    rm nodejs.tar.xz && \
    npm install -g npm@latest && \
    fc-cache -f -v && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install
# RUN npm ci --omit=dev # The `npm ci` command can only install with an existing package-lock.json

# Copy source code and tsconfig
COPY tsconfig.json ./
COPY vitest.config.ts ./
COPY src/ ./src
COPY tests/ ./tests

# Build the application and validate output
RUN npm run build

# Production Stage
FROM ubuntu:24.04 AS production
ARG NODE_VERSION
ARG TARGETARCH

# Add environment variables
ENV NODE_ENV=production
ENV APP_NAME='EU LDT Play and Visualise'
ENV APP_VERSION='0.0.1'
ENV ENVIRONMENT='Production'
ENV SERVICE_NAME='Play and Visualise Backend'
ENV CORS_ORIGINS=*
ENV DISK_LIMIT=90
ENV CPU_LIMIT=90
ENV MEMORY_LIMIT=90
ENV PORT=3000
ENV DB_DIALECT='postgres'
ENV DB_PORT=5432

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        gnupg \
        xz-utils \
    && \
    ARCH="${TARGETARCH:-amd64}" && \
    NODE_ARCH="x64" && \
    if [ "$ARCH" = "arm64" ]; then NODE_ARCH="arm64"; fi && \
    curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-${NODE_ARCH}.tar.xz" -o nodejs.tar.xz && \
    tar -xJf nodejs.tar.xz -C /usr/local --strip-components=1 --no-same-owner && \
    rm nodejs.tar.xz && \
    npm install -g npm@latest && \
    \
    apt-get install -y --no-install-recommends \
        fontconfig \
        fonts-liberation \
        libcurl4 \
        libegl1 \
        libgl1 \
        libglx0 \
        libicu74 \
        libicu-dev \
        libjpeg-turbo8 \
        libopengl0 \
        libpng16-16t64 \
        libuv1-dev \
        libwebp-dev \
        xvfb \
    && \
    fc-cache -f -v && \
    adduser --system --group node && \
    \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder --chown=node:node /app/package*.json ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist

RUN npm prune --production

RUN mkdir -p /app/dist/plugins/logging/logs \
    && chown -R node:node /app/dist/plugins/logging/logs \
    && touch /app/api_documentation.yml \
    && chown -R node:node /app/api_documentation.yml

USER node

EXPOSE 3000

# Start the app. If we use array syntax, it doesn't run, so we use xvfb-run this way
CMD xvfb-run --auto-servernum --server-args="-screen 0 1024x768x24" npm start
