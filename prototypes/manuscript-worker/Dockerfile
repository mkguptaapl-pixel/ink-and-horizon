FROM node:24-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates clamav clamav-freshclam \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/orvania-worker
COPY worker.mjs ./worker.mjs
USER node
ENTRYPOINT ["node", "worker.mjs"]
