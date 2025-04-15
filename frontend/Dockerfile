# Etapa 1: build
FROM node:23.11-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --legacy-peer-deps

COPY . .
RUN npm run build

# Etapa 2: nginx para servir los estáticos
# FROM nginx:stable-alpine

# COPY --from=builder /app/build /usr/share/nginx/html
# COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 5173

# CMD ["nginx", "-g", "daemon off;"]
CMD ["npm", "run", "dev"]
