FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# auth dir must be mounted as a volume to persist QR credentials
RUN mkdir -p auth

EXPOSE 3000

CMD ["node", "src/index.js"]
