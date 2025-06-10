# Builder Stage
FROM node:22-alpine as builder
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install && npm install
# RUN npm ci

# Copy source code and tsconfig
COPY tsconfig.json ./
COPY vitest.config.ts ./
COPY src/ ./src

# Add a non-root user
RUN addgroup -S app && adduser -S -G app app && \ 
    chown -R app:app /app
USER app

# Build the application and validate output
RUN npm run build && \ 
if [ ! -f dist/index.js ]; then \
    echo "❌ ERROR: dist/index.js not found after build" && exit 1; \
elif [ ! -s dist/index.js ]; then \
    echo "❌ ERROR: dist/index.js is empty" && exit 1; \
else \
    echo "✅ Build output validated: dist/index.js exists and it is not empty"; \
fi

# CMD ["tail", "-f", "/dev/null"]

# Production Stage
FROM node:22-alpine AS production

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
ENV JWT_SECRET='_%TOOL1-JWT-SECRET%_'
ENV SESSION_SECRET='_%SESSION-SECRET%_'

# Add non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
WORKDIR /app

# Copy only necessary files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

RUN chown -R appuser:appgroup /app && chmod -R 775 /app

USER appuser

EXPOSE 3000

# Start the app
CMD ["npm", "start"]