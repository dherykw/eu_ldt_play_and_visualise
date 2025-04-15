# Usamos una imagen oficial de Node. Se recomienda usar la versión LTS para entornos productivos.
FROM node:23.11-alpine

# Establecemos el directorio de trabajo dentro del contenedor.
WORKDIR /app

# Copiamos primero los archivos de dependencias para aprovechar el cache de Docker.
COPY package*.json ./

# Instalamos las dependencias de la aplicación.
RUN npm install

# Copiamos el resto del código de la aplicación al contenedor.
COPY . .

# Definimos el puerto en el que la aplicación va a escucharse.
EXPOSE 3000

# Comando para ejecutar la aplicación.
CMD ["npm", "run", "dev"]
