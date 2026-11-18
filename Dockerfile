FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node server.mjs package.json ./
COPY --chown=node:node public ./public
RUN mkdir /app/data && chown node:node /app/data
USER node
ENV HOST=0.0.0.0 PORT=4287 DATA_DIR=/app/data
VOLUME /app/data
EXPOSE 4287
CMD ["node","server.mjs"]
