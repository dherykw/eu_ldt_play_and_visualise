# Builder Stage
FROM node:22-alpine AS builder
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
RUN npm run build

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
ENV DB_PORT=5432


ENV AUTH_PROVIDER='TOOL5'
ENV OAUTH2_REALM='LDT'
ENV OAUTH2_CLIENT_ID='tool1'
ENV OAUTH2_BASE_URL='https://im-int.ldttoolbox.app'
ENV OAUTH2_CLIENT_SECRET='your_secret'
ENV OAUTH2_CALLBACK_URL='https://pv-int.ldttoolbox.app/api/auth/callback'
ENV FRONTEND_URL='https://pv-int.ldttoolbox.app'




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