# ── Build stage ───────────────────────────────────────────────────────────────
FROM node
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .

CMD ["./node_modules/.bin/ng", "serve", "--host", "0.0.0.0", "--port", "80"]
