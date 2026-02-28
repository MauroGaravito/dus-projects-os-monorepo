FROM node:20-bullseye

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY prisma ./prisma
COPY scripts ./scripts
COPY tsconfig*.json nest-cli.json ./
COPY src ./src

RUN npm run build
RUN chmod +x scripts/docker-start.sh

EXPOSE 3000

CMD ["./scripts/docker-start.sh"]
