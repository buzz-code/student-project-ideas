FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080 TZ=Asia/Jerusalem DB_FILE=/data/kav.db
COPY package.json server.mjs ./
COPY src ./src
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "server.mjs"]
