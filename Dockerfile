FROM node:20-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    git python3 make g++ curl bash \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g @expo/ngrok@^4.0.2

WORKDIR /app

COPY letterapp/package.json letterapp/package-lock.json* ./
RUN npm install --legacy-peer-deps && \
    node -e "const fs=require('fs'),p=JSON.parse(fs.readFileSync('node_modules/expo-modules-core/package.json')); p.main='index.js'; fs.writeFileSync('node_modules/expo-modules-core/package.json',JSON.stringify(p,null,2))"

EXPOSE 8081 19000 19001 19002

CMD ["npx", "expo", "start", "--tunnel"]
