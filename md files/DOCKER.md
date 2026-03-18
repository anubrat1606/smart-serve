# Docker Deployment Guide

This guide provides comprehensive instructions for deploying SmartServe using Docker and Docker Compose.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Docker Compose Configuration](#docker-compose-configuration)
- [Environment Configuration](#environment-configuration)
- [Building and Starting Containers](#building-and-starting-containers)
- [Service Architecture](#service-architecture)
- [Port Mappings](#port-mappings)
- [Volume Configuration](#volume-configuration)
- [Health Checks](#health-checks)
- [Troubleshooting](#troubleshooting)
- [Production Deployment](#production-deployment)

## Prerequisites

Before deploying with Docker, ensure you have:

- Docker Engine 20.10+ installed
- Docker Compose 2.0+ installed
- At least 4GB of available RAM
- 10GB of free disk space
- Valid Firebase credentials
- MongoDB connection string (or use the included MongoDB container)

### Installing Docker

**macOS:**
```bash
brew install --cask docker
```

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install docker-ce docker-ce-cli containerd.io docker-compose-plugin
```

**Windows:**
Download and install Docker Desktop from [docker.com](https://www.docker.com/products/docker-desktop)

## Docker Compose Configuration

The `docker-compose.yml` file defines three services:

### Services Overview

1. **mongodb** - MongoDB database server
2. **backend** - Node.js/Express API server
3. **frontend** - React/Vite application

### Complete docker-compose.yml Structure

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:6.0
    container_name: smartserve-mongodb
    restart: unless-stopped
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
    environment:
      MONGO_INITDB_DATABASE: smartserve
    healthcheck:
      test: ["CMD", "mongosh", "--eval", "db.adminCommand('ping')"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: smartserve-backend
    restart: unless-stopped
    ports:
      - "5000:5000"
    volumes:
      - ./backend/logs:/app/logs
      - ./backend/.env:/app/.env
    environment:
      - NODE_ENV=production
      - DOCKER_ENV=true
      - MONGODB_URI=mongodb://mongodb:27017/smartserve
    depends_on:
      mongodb:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: smartserve-frontend
    restart: unless-stopped
    ports:
      - "5173:5173"
    environment:
      - VITE_API_URL=http://localhost:5000
    depends_on:
      - backend

volumes:
  mongodb_data:
```

## Environment Configuration

### Backend Environment Variables

Create a `.env` file in the `backend/` directory with the following variables:

#### Required Variables

```bash
# MongoDB Configuration
MONGODB_URI=mongodb://mongodb:27017/smartserve

# JWT Authentication
JWT_SECRET=your-secure-jwt-secret-minimum-32-characters-long

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
FIREBASE_DATABASE_URL=https://your-project-id-default-rtdb.firebaseio.com

# Server Configuration
PORT=5000
NODE_ENV=production
FRONTEND_URL=http://localhost:5173
```

#### Optional Variables (for enhanced features)

```bash
# Google Gemini AI (for smart analytics)
GEMINI_API_KEY=your-gemini-api-key

# Google Maps API (for real-time tracking)
GOOGLE_MAPS_API_KEY=your-google-maps-api-key

# Logging Configuration
LOG_LEVEL=info

# Docker Environment Flag
DOCKER_ENV=true
```

### Frontend Environment Variables

Create a `.env` file in the `frontend/` directory:

```bash
# Backend API URL
VITE_API_URL=http://localhost:5000

# Firebase Web SDK
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your-project-id-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=000000000000
VITE_FIREBASE_APP_ID=1:000000000000:web:0000000000000000

# Google Maps API (optional, for real-time tracking)
VITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key
```

## Building and Starting Containers

### First-Time Setup

1. **Clone the repository:**
```bash
git clone <repository-url>
cd smartserve
```

2. **Configure environment variables:**
```bash
# Copy example files
cp .env.example backend/.env
cp frontend/.env.example frontend/.env

# Edit with your credentials
nano backend/.env
nano frontend/.env
```

3. **Build and start all services:**
```bash
docker-compose up --build -d
```

The `--build` flag rebuilds images, and `-d` runs containers in detached mode.

### Subsequent Starts

After the initial setup, simply run:
```bash
docker-compose up -d
```

### Stopping Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: deletes database data)
docker-compose down -v
```

### Viewing Logs

```bash
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mongodb

# View last 100 lines
docker-compose logs --tail=100 backend
```

## Service Architecture

### Network Communication

All services communicate through a Docker bridge network:

- Frontend → Backend: `http://backend:5000`
- Backend → MongoDB: `mongodb://mongodb:27017/smartserve`
- Host → Frontend: `http://localhost:5173`
- Host → Backend: `http://localhost:5000`
- Host → MongoDB: `mongodb://localhost:27017`

### Service Dependencies

```
frontend → backend → mongodb
```

The `depends_on` configuration ensures services start in the correct order.

## Port Mappings

| Service  | Container Port | Host Port | Description                |
|----------|----------------|-----------|----------------------------|
| Frontend | 5173           | 5173      | React development server   |
| Backend  | 5000           | 5000      | Express API server         |
| MongoDB  | 27017          | 27017     | MongoDB database           |

To change host ports, modify the `docker-compose.yml`:
```yaml
ports:
  - "8080:5000"  # Maps host port 8080 to container port 5000
```

## Volume Configuration

### MongoDB Data Volume

```yaml
volumes:
  - mongodb_data:/data/db
```

This named volume persists MongoDB data across container restarts.

### Backend Logs Volume

```yaml
volumes:
  - ./backend/logs:/app/logs
```

This bind mount makes backend logs accessible on the host filesystem at `backend/logs/`.

### Backing Up MongoDB Data

```bash
# Create backup
docker exec smartserve-mongodb mongodump --out=/data/backup

# Copy backup to host
docker cp smartserve-mongodb:/data/backup ./mongodb-backup

# Restore from backup
docker exec -i smartserve-mongodb mongorestore /data/backup
```

## Health Checks

### Backend Health Check

The backend service includes a health check endpoint:

```bash
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 3600,
  "services": {
    "mongodb": "connected",
    "gemini": "configured",
    "googleMaps": "configured"
  }
}
```

### MongoDB Health Check

```bash
docker exec smartserve-mongodb mongosh --eval "db.adminCommand('ping')"
```

### Checking Service Status

```bash
# View all container statuses
docker-compose ps

# Check specific service health
docker inspect --format='{{.State.Health.Status}}' smartserve-backend
```

## Troubleshooting

### Common Issues and Solutions

#### 1. Container Fails to Start

**Symptom:** Container exits immediately after starting

**Solution:**
```bash
# Check logs for error messages
docker-compose logs backend

# Common causes:
# - Missing environment variables
# - Invalid MongoDB connection string
# - Port already in use
```

#### 2. MongoDB Connection Failed

**Symptom:** Backend logs show "MongoNetworkError" or "ECONNREFUSED"

**Solution:**
```bash
# Verify MongoDB is running
docker-compose ps mongodb

# Check MongoDB logs
docker-compose logs mongodb

# Ensure backend uses correct connection string
# In docker-compose.yml: mongodb://mongodb:27017/smartserve
# NOT: mongodb://localhost:27017/smartserve
```

#### 3. Environment Variables Not Loading

**Symptom:** Backend logs show "Missing required environment variables"

**Solution:**
```bash
# Verify .env file exists
ls -la backend/.env

# Check file is mounted correctly
docker exec smartserve-backend cat /app/.env

# Rebuild containers after .env changes
docker-compose up --build -d
```

#### 4. Port Already in Use

**Symptom:** "Bind for 0.0.0.0:5000 failed: port is already allocated"

**Solution:**
```bash
# Find process using the port
lsof -i :5000

# Kill the process or change port in docker-compose.yml
ports:
  - "5001:5000"
```

#### 5. Frontend Cannot Connect to Backend

**Symptom:** Frontend shows network errors or "Failed to fetch"

**Solution:**
```bash
# Verify backend is running
curl http://localhost:5000/api/health

# Check CORS configuration in backend
# Ensure FRONTEND_URL matches frontend URL

# Verify frontend .env has correct API URL
cat frontend/.env | grep VITE_API_URL
```

#### 6. Logs Not Appearing

**Symptom:** No logs in `backend/logs/` directory

**Solution:**
```bash
# Create logs directory
mkdir -p backend/logs

# Set correct permissions
chmod 755 backend/logs

# Restart backend container
docker-compose restart backend
```

#### 7. Out of Memory Errors

**Symptom:** Container crashes with "JavaScript heap out of memory"

**Solution:**
```yaml
# Add memory limits to docker-compose.yml
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 2G
        reservations:
          memory: 1G
```

#### 8. Firebase Authentication Fails

**Symptom:** "Firebase Admin SDK initialization failed"

**Solution:**
```bash
# Verify Firebase credentials are correct
docker exec smartserve-backend node -e "console.log(process.env.FIREBASE_PROJECT_ID)"

# Ensure private key has proper newline characters
# Use double quotes in .env: FIREBASE_PRIVATE_KEY="-----BEGIN..."

# Check Firebase project settings match credentials
```

### Debugging Commands

```bash
# Enter backend container shell
docker exec -it smartserve-backend sh

# Enter MongoDB shell
docker exec -it smartserve-mongodb mongosh

# View container resource usage
docker stats

# Inspect container configuration
docker inspect smartserve-backend

# View container filesystem
docker exec smartserve-backend ls -la /app

# Test network connectivity between containers
docker exec smartserve-backend ping mongodb
```

### Resetting Everything

If all else fails, completely reset the Docker environment:

```bash
# Stop and remove all containers, networks, and volumes
docker-compose down -v

# Remove all SmartServe images
docker rmi $(docker images | grep smartserve | awk '{print $3}')

# Rebuild from scratch
docker-compose up --build -d
```

## Production Deployment

### Production Optimizations

1. **Use production-ready MongoDB:**
```yaml
mongodb:
  image: mongo:6.0
  environment:
    MONGO_INITDB_ROOT_USERNAME: admin
    MONGO_INITDB_ROOT_PASSWORD: secure-password
  command: --auth
```

2. **Enable SSL/TLS:**
```yaml
backend:
  environment:
    - NODE_ENV=production
    - SSL_ENABLED=true
```

3. **Use reverse proxy (Nginx):**
```yaml
nginx:
  image: nginx:alpine
  ports:
    - "80:80"
    - "443:443"
  volumes:
    - ./nginx.conf:/etc/nginx/nginx.conf
    - ./ssl:/etc/nginx/ssl
```

4. **Set resource limits:**
```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 2G
```

5. **Enable log rotation:**
```yaml
backend:
  logging:
    driver: "json-file"
    options:
      max-size: "10m"
      max-file: "3"
```

### Security Best Practices

- Never commit `.env` files to version control
- Use Docker secrets for sensitive data in production
- Regularly update base images for security patches
- Implement network segmentation with Docker networks
- Use read-only filesystems where possible
- Run containers as non-root users

### Monitoring and Maintenance

```bash
# Monitor container health
docker-compose ps

# Check resource usage
docker stats

# View aggregated logs
docker-compose logs -f --tail=100

# Backup database regularly
docker exec smartserve-mongodb mongodump --out=/data/backup

# Update images
docker-compose pull
docker-compose up -d
```

## Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [MongoDB Docker Hub](https://hub.docker.com/_/mongo)
- [Node.js Docker Best Practices](https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md)

## Support

For issues specific to SmartServe deployment, please check:
- [Main README](../README.md)
- [Troubleshooting Guide](./TROUBLESHOOTING.md)
- [API Documentation](./API.md)
