# One image per app, picked with --target: `front` renders the shop with Node, `admin` and
# `driver` are files behind a small nginx. See README.md, "Deploy".
FROM node:24-slim AS deps
RUN npm install -g pnpm@12.5.1
WORKDIR /app
# Dependencies first, so a code change does not install them again.
COPY .npmrc package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY front/package.json front/
COPY admin/package.json admin/
COPY driver/package.json driver/
COPY packages/api/package.json packages/api/
COPY packages/ui/package.json packages/ui/

FROM deps AS source
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .

FROM source AS front-build
RUN pnpm --filter front build

# What the built shop still imports from node_modules.
FROM deps AS front-deps
RUN pnpm install --frozen-lockfile --ignore-scripts --prod --filter front

# The dashboard and the driver app have no server: the addresses are written into the files here.
FROM source AS admin-build
ARG PUBLIC_API_BASE_URL
ARG PUBLIC_FRONT_URL
ARG PUBLIC_DRIVER_URL
RUN pnpm --filter admin build

FROM source AS driver-build
ARG PUBLIC_API_BASE_URL
ENV PUBLIC_DEMO_GPS=false
RUN pnpm --filter driver build

FROM node:24-slim AS front
ENV NODE_ENV=production
WORKDIR /app/front
COPY --from=front-deps /app/node_modules /app/node_modules
COPY --from=front-deps /app/front/node_modules ./node_modules
COPY --from=front-build /app/front/package.json ./
COPY --from=front-build /app/front/build ./build
USER node
EXPOSE 3000
CMD ["node", "build"]

FROM nginx:stable-alpine AS admin
COPY deploy/spa.conf /etc/nginx/conf.d/default.conf
COPY --from=admin-build /app/admin/build /usr/share/nginx/html

FROM nginx:stable-alpine AS driver
COPY deploy/spa.conf /etc/nginx/conf.d/default.conf
COPY --from=driver-build /app/driver/build /usr/share/nginx/html
