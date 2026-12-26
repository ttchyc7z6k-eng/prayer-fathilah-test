FROM node:24-bookworm-slim
WORKDIR /srv/kitaban
COPY PushServer/package*.json ./PushServer/
RUN cd PushServer && npm ci --omit=dev
COPY PushServer/*.cjs ./PushServer/
COPY App/vendor/astronomy.js ./App/vendor/astronomy.js
COPY App/eclipse-geometry.js ./App/eclipse-geometry.js
RUN mkdir /data && chown node:node /data
WORKDIR /srv/kitaban/PushServer
ENV HOST=0.0.0.0 PORT=8080 KITABAN_DB=/data/kitaban.sqlite
EXPOSE 8080
CMD ["node","server.cjs"]
