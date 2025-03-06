# syntax=docker/dockerfile:1

FROM node:lts-alpine
WORKDIR /api

COPY . .

RUN rm -rf node_modules

RUN npm i

CMD ["node", "server.js"]

EXPOSE 8006