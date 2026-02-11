# Use the latest Node 24 on Alpine Linux
FROM node:24-alpine

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of your React/Vite code
COPY . .

# Expose Vite's default port
EXPOSE 5173

# Run Vite with --host so it's accessible outside the container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]