FROM node:18

# Note: transformers.js doesn't require system dependencies - it runs entirely in Node.js
# If you want to use chromadb-default-embed instead, uncomment the lines below:
# RUN apt-get update && apt-get install -y \
#     libgomp1 \
#     libgl1 \
#     libglib2.0-0 \
#     && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Expose port
EXPOSE 3000

# Start the application
CMD ["npm", "run", "start:dev"]

