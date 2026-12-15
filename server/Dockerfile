FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
# Only the source code is copied: no node_modules and no .env file
COPY src ./src
EXPOSE 4000
CMD ["node", "src/index.js"]
