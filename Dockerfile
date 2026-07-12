FROM node:24.12.0
COPY . /app
WORKDIR /app
RUN npm install -g pnpm
RUN pnpm install
EXPOSE 3000