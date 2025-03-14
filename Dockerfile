# syntax = docker/dockerfile:1

ARG NODE_VERSION=22.13.0
FROM node:${NODE_VERSION}-slim as base

LABEL fly_launch_runtime="Remix/Prisma"

WORKDIR /app
ENV NODE_ENV="production"

# Throw-away build stage to reduce size of final image
FROM base as build
ENV NODE_OPTIONS="--max-old-space-size=8192"

# Install packages needed to build node modules
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential node-gyp openssl pkg-config python-is-python3

ARG NPM_AUTH_TOKEN
ARG TIPTAP_REGISTERY_TOKEN
RUN echo "//registry.npmjs.org/:_authToken=${NPM_AUTH_TOKEN}" > ./.npmrc
RUN echo "@tiptap-pro:registry=https://registry.tiptap.dev/" >> ./.npmrc
RUN echo "//registry.tiptap.dev/:_authToken=${TIPTAP_REGISTERY_TOKEN}" >> ./.npmrc

# Install node modules
COPY --link package-lock.json package.json ./
RUN npm ci --include=dev

# Generate Prisma Client
ARG DIRECT_URL
ARG DATABASE_URL
COPY --link prisma .
RUN npx prisma generate --sql

# Copy application code
COPY --link . .

# Build application
RUN npm run build

# Remove development dependencies but KEEP native modules
RUN npm prune --omit=dev --omit=optional=false

# Final stage for app image
FROM base

ENV PORT=8080

# Install packages needed for running native modules
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y openssl util-linux build-essential python-is-python3 && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Copy built application, including node_modules with native extensions
COPY --from=build /app /app

# Set NODE_OPTIONS for production
ENV NODE_OPTIONS="--max-old-space-size=8192 --require ./appsignal.cjs"

# Start the server
EXPOSE 8080
CMD [ "npm", "run", "start" ]
