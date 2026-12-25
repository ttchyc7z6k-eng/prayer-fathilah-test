FROM node:24-bookworm-slim
WORKDIR /srv/kitaban
COPY PushServer/package*.json ./PushServer/
RUN cd PushServer && npm ci --omit=dev
COPY PushServer/*.cjs ./PushServer/
COPY App/ ./App/
RUN mkdir /data && chown node:node /data
USER node
WORKDIR /srv/kitaban/PushServer
ENV PORT=8080 KITABAN_DB=/data/kitaban.sqlite
EXPOSE 8080
CMD ["node","preview.cjs"]
