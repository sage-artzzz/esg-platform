#!/bin/bash
# Database initialization script

set -e

echo "Initializing ESG ScoreHub database..."

# Wait for PostgreSQL to be ready
echo "Waiting for PostgreSQL..."
until pg_isready -h db -U "${POSTGRES_USER:-esg_user}" -d "${POSTGRES_DB:-esg_platform}"; do
    echo "PostgreSQL is unavailable - sleeping"
    sleep 1
done

echo "PostgreSQL is ready!"

# Create tables
echo "Creating database tables..."
python -c "
from app.database import engine, Base
from app.models import *
Base.metadata.create_all(bind=engine)
print('Tables created successfully!')
"

echo "Database initialization complete!"