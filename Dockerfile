FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Hugging Face Spaces uses port 7860 by default; Render/Railway inject PORT automatically
ENV PORT=7860
EXPOSE 7860

CMD ["npm", "start"]
