# ESG ScoreHub - Full-Stack ESG Scoring & Carbon Tracking Platform

A comprehensive ESG (Environmental, Social, Governance) scoring and carbon tracking platform built with FastAPI backend and React frontend.

![ESG ScoreHub](https://img.shields.io/badge/ESG-ScoreHub-green)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi)
![React](https://img.shields.io/badge/React-61DAFB?logo=react)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?logo=postgresql)

## 🌟 Features

### Core Functionality
- **User Roles**: Company Admin, Investor, Platform Admin
- **Company Onboarding**: Complete profile management with sector classification
- **ESG Data Input**: GRI, SASB, TCFD-aligned data entry forms
- **Carbon Tracking**: Scope 1-3 emissions tracking with net-zero progress monitoring
- **ESG Scoring Engine**: Weighted scoring with sector-specific materiality
- **Peer Benchmarking**: Percentile rankings and sector comparisons
- **Investor Portal**: Company search, watchlist, and comparison tools
- **Admin Panel**: User management and data verification workflows

### Technical Highlights
- JWT-based authentication with refresh tokens
- Role-based access control (RBAC)
- Real-time data visualization with charts
- Responsive design with Tailwind CSS
- PostgreSQL database with SQLAlchemy ORM
- Docker containerization with Docker Compose
- Makefile for easy command management

## 🚀 Quick Start (Docker)

The easiest way to get started is using Docker and Make:

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/)
- [Docker Compose](https://docs.docker.com/compose/install/)
- [Make](https://www.gnu.org/software/make/) (usually pre-installed on macOS/Linux)

### One-Command Setup

```bash
# Clone the repository
git clone <repository-url>
cd esg-platform

# Initial setup (creates env files, builds images, starts services)
make setup
```

That's it! The application will be available at:
- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **pgAdmin** (Database GUI): http://localhost:5050

### Common Make Commands

```bash
# Start all services
make up

# Stop all services
make down

# View logs
make logs

# Restart services
make restart

# Development mode (with hot reload)
make dev

# Production mode
make prod

# Database operations
make migrate          # Run migrations
make seed             # Seed with sample data
make backup-db        # Backup database

# Development helpers
make shell-backend    # Open shell in backend container
make shell-db         # Open PostgreSQL shell
make api-docs         # Open API documentation

# See all available commands
make help
```

## 🏗️ Architecture

```
esg-platform/
├── backend/                 # FastAPI Backend
│   ├── app/
│   │   ├── main.py         # FastAPI application entry
│   │   ├── models.py       # SQLAlchemy database models
│   │   ├── schemas.py      # Pydantic request/response schemas
│   │   ├── auth.py         # JWT authentication utilities
│   │   ├── scoring_engine.py # ESG scoring algorithm
│   │   ├── database.py     # Database configuration
│   │   ├── config.py       # Application settings
│   │   └── routers/        # API route handlers
│   ├── Dockerfile          # Backend Docker image
│   ├── requirements.txt
│   └── .dockerignore
│
├── frontend/               # React + TypeScript Frontend
│   ├── src/
│   │   ├── pages/          # Page components
│   │   ├── components/     # Reusable components
│   │   ├── contexts/       # React contexts (Auth, Toast)
│   │   ├── services/       # API service layer
│   │   ├── types/          # TypeScript type definitions
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── Dockerfile          # Frontend Docker image
│   ├── Dockerfile.dev      # Development Dockerfile
│   ├── nginx.conf          # Nginx configuration
│   └── package.json
│
├── docker-compose.yml      # Main Docker Compose configuration
├── docker-compose.prod.yml # Production configuration
├── docker-compose.override.yml # Development overrides
├── Makefile                # Common commands
├── .env.example            # Environment template
└── README.md
```

## 🐳 Docker Services

| Service | Description | Port | Access |
|---------|-------------|------|--------|
| `db` | PostgreSQL database | 5432 | Internal |
| `backend` | FastAPI application | 8000 | http://localhost:8000 |
| `frontend` | React application | 3001 | http://localhost:3001 |
| `redis` | Redis cache | 6379 | Internal |
| `pgadmin` | Database management UI | 5050 | http://localhost:5050 |

## ⚙️ Manual Setup (Without Docker)

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your database URL and secret key
```

5. Run the development server:
```bash
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
# Create .env file
echo "VITE_API_URL=http://localhost:8000/api" > .env
```

4. Run the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## 📊 ESG Scoring Methodology

### Category Weights by Sector

| Sector | Environmental | Social | Governance |
|--------|--------------|--------|------------|
| Technology | 25% | 35% | 40% |
| Energy | 50% | 25% | 25% |
| Financials | 20% | 30% | 50% |
| Healthcare | 20% | 45% | 35% |
| Consumer | 35% | 35% | 30% |
| Industrials | 40% | 30% | 30% |
| Materials | 50% | 25% | 25% |
| Utilities | 55% | 25% | 20% |
| Real Estate | 45% | 30% | 25% |
| Communication | 25% | 35% | 40% |

### Scoring Components

1. **Environmental Score** (0-100)
   - Energy efficiency and renewable energy percentage
   - Waste recycling rate
   - Water usage management
   - Carbon emissions intensity

2. **Social Score** (0-100)
   - Gender diversity and minority representation
   - Employee turnover and training
   - Safety incidents
   - Community investment

3. **Governance Score** (0-100)
   - Board independence and diversity
   - Ethics violations
   - Framework alignment (GRI, SASB, TCFD)
   - Audit committee independence

### Dual Materiality

- **Financial Materiality**: Issues that affect company value (higher governance weight)
- **Impact Materiality**: Company's impact on stakeholders (higher environmental/social weight)

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/refresh` | Refresh access token |
| GET | `/api/auth/me` | Get current user |

### Companies
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/companies/` | List companies |
| POST | `/api/companies/` | Create company |
| GET | `/api/companies/{id}` | Get company details |
| PUT | `/api/companies/{id}` | Update company |
| GET | `/api/companies/my/company` | Get user's company |

### ESG Data
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/esg-data/company/{id}` | Get company ESG data |
| POST | `/api/esg-data/` | Submit ESG data |
| PUT | `/api/esg-data/{id}` | Update ESG data |

### Carbon Tracking
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/carbon/company/{id}` | Get carbon data |
| POST | `/api/carbon/` | Submit carbon data |
| GET | `/api/carbon/company/{id}/trend` | Get emissions trend |
| GET | `/api/carbon/company/{id}/net-zero-progress` | Get net zero progress |

### Scoring
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/scoring/calculate/{id}` | Calculate ESG score |
| GET | `/api/scoring/company/{id}/scorecard` | Get full scorecard |
| POST | `/api/scoring/compare` | Compare companies |
| GET | `/api/scoring/leaderboard` | Get ESG leaderboard |

## 🛠️ Development Commands

### Docker Compose Directly

```bash
# Build and start all services
docker-compose up --build

# Start in detached mode
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Stop and remove volumes (WARNING: deletes data!)
docker-compose down -v

# Restart a specific service
docker-compose restart backend

# Execute command in container
docker-compose exec backend python -c "print('Hello')"
```

### Database Operations

```bash
# Run migrations
make migrate

# Create new migration
make makemigrations msg="description"

# Seed database
make seed

# Backup database
make backup-db

# Reset database (WARNING: destructive!)
make db-reset

# Access PostgreSQL shell
make shell-db
```

### Testing

```bash
# Run backend tests
make test

# Run tests with coverage
make test-coverage

# Lint backend code
make lint-backend

# Type check backend
make type-check-backend
```

## 🔐 Security

- JWT authentication with configurable expiration
- Password hashing with bcrypt
- Role-based access control (RBAC)
- CORS protection
- Input validation with Pydantic
- Non-root Docker containers
- Security headers in nginx

## 🚀 Production Deployment

### Using Docker Compose Production File

1. Set up production environment variables:
```bash
cp .env.example .env
# Edit .env with production values
```

2. Start production services:
```bash
make prod
```

### Environment Variables for Production

```bash
# Required
SECRET_KEY=your-secure-random-key
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/db
CORS_ORIGINS=https://yourdomain.com

# Optional
DEBUG=False
LOG_LEVEL=WARNING
REDIS_URL=redis://redis:6379/0
```

## 📝 Environment Variables Reference

| Variable | Description | Default |
|----------|-------------|---------|
| `POSTGRES_USER` | Database username | esg_user |
| `POSTGRES_PASSWORD` | Database password | esg_password |
| `POSTGRES_DB` | Database name | esg_platform |
| `SECRET_KEY` | JWT secret key | (required) |
| `DEBUG` | Debug mode | True |
| `CORS_ORIGINS` | Allowed CORS origins | localhost |
| `VITE_API_URL` | Frontend API URL | http://localhost:8000/api |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -am 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 📞 Support

For support, email support@esgscorehub.com or open an issue on GitHub.

## 🙏 Acknowledgments

- [FastAPI](https://fastapi.tiangolo.com/) - Modern web framework
- [React](https://reactjs.org/) - UI library
- [Tailwind CSS](https://tailwindcss.com/) - CSS framework
- [Recharts](https://recharts.org/) - Charting library
- [SQLAlchemy](https://www.sqlalchemy.org/) - Database toolkit
