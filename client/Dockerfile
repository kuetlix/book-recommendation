FROM node:22-slim
WORKDIR /app
# The browser calls the API, so this address must be reachable from the host
ARG VITE_API_URL=http://localhost:4000/api
ENV VITE_API_URL=$VITE_API_URL
COPY package*.json ./
RUN npm ci
# Only the files the build needs: no node_modules, no dist, no .env
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build
EXPOSE 5173
CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]
