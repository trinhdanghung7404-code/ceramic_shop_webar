FROM node:20-alpine

WORKDIR /app

COPY package.json server.js ./
COPY public ./public

ENV PORT=8080
ENV BACKEND_URL=http://127.0.0.1:5000

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1

CMD ["node", "server.js"]
