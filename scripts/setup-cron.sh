#!/bin/bash
# Setup system cron for ETL (alternative to Docker cron service)

# Create cron job script
cat > /opt/our-voice-rights/scripts/run-etl.sh << 'EOF'
#!/bin/bash
cd /opt/our-voice-rights
docker compose exec -T web npm run etl
EOF

chmod +x /opt/our-voice-rights/scripts/run-etl.sh

# Add to crontab
# Runs at 02:00 IST (20:30 UTC previous day)
(crontab -l 2>/dev/null; echo "30 20 * * * /opt/our-voice-rights/scripts/run-etl.sh >> /opt/our-voice-rights/logs/cron.log 2>&1") | crontab -

echo "Cron job installed. View with: crontab -l"

