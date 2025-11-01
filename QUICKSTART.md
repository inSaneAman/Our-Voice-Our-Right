# Quick Start Guide

## Local Development

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Setup Environment**
   ```bash
   cp .env.example .env
   # Edit .env with your values:
   # - MONGODB_URI (local or remote)
   # - DATA_GOV_API_KEY
   # - DATA_GOV_DATASET_ID_MGNREGA_MONTHLY
   ```

3. **Start MongoDB** (if using local Docker)
   ```bash
   docker-compose up -d mongodb
   ```

4. **Seed Database**
   ```bash
   npm run seed
   ```

5. **Run Development Server**
   ```bash
   npm run dev
   ```

6. **Access Application**
   - Open http://localhost:3000
   - Select a state and district
   - View dashboard with metrics

## Manual ETL Trigger

```bash
# Run ETL job manually
npm run etl
```

## Production Build

```bash
# Build
npm run build

# Start production server
npm start
```

## Docker Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop services
docker-compose down
```

## Troubleshooting

### MongoDB Connection Issues
- Verify `MONGODB_URI` in `.env`
- Check MongoDB is running: `docker ps`
- Test connection: `docker exec -it our-voice-mongodb mongosh`

### ETL Not Working
- Check `DATA_GOV_API_KEY` is set
- Verify API key is valid
- Check logs: `npm run etl` (for errors)

### App Not Loading
- Check environment variables
- Verify build succeeded: `npm run build`
- Check browser console for errors

## Next Steps

1. Add PWA icons to `public/icons/`
2. Configure domain in `nginx.conf` (production)
3. Set up SSL certificate (production)
4. Configure PM2 (production)

For detailed deployment instructions, see [DEPLOY.md](./DEPLOY.md).

