# Builds the apps and deploys them to Cloudflare Workers. Nothing is served from this
# image: Workers run the uploaded code, not a container. See README.md, "Deploy".
FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && \
    rm -rf /var/lib/apt/lists/* && npm install -g pnpm@12.5.1 && \
    mkdir /app && chown node:node /app
USER node
WORKDIR /app

# Dependencies first, so a code change does not install them again.
COPY --chown=node:node .npmrc package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --chown=node:node front/package.json front/
COPY --chown=node:node admin/package.json admin/
COPY --chown=node:node driver/package.json driver/
COPY --chown=node:node packages/api/package.json packages/api/
COPY --chown=node:node packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile --ignore-scripts

COPY --chown=node:node . .
ENTRYPOINT ["./deploy.sh"]
CMD ["all"]
