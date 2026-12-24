FROM node:22-slim AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# These end up in the pages, so they must be known when the site is built.
ARG NEXT_PUBLIC_SITE_NAME NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_CONTACT_EMAIL NEXT_PUBLIC_GA_ID \
    NEXT_PUBLIC_ADSENSE_CLIENT NEXT_PUBLIC_ADSENSE_SLOT_TOOL NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE \
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION NEXT_PUBLIC_CONVERTER_SOURCE_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build && mkdir -p public

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
