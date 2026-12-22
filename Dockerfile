
FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY server.js ./
COPY index.html ./

EXPOSE 10000

CMD ["npm", "start"]
