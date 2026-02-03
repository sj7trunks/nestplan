# NestPlan

A retirement planning application that helps you track and project your retirement savings across multiple account types with year-over-year growth visualizations.

## Why NestPlan?

Managing retirement projections in a single spreadsheet file was easy enough, but being able to see where you are at a glance made tracking progress more engaging and fun. Scanning for your target retirement year in a spreadsheet was often messy, especially when viewing on a small mobile device. NestPlan solves this by providing:

- A clean, responsive interface that works on desktop and mobile
- Your target retirement year highlighted in green for instant visibility
- Collapsible columns on mobile that expand when you rotate to landscape
- Interactive charts that let you visualize your progress at a glance

## Features

### Account Management
- **Multiple Account Types**: Track 401(k), IRA, Roth IRA, Brokerage, and custom accounts
- **Dynamic Accounts**: Add new accounts anytime or disable closed accounts while preserving history
- **Per-Account Interest Rates**: Set expected growth rates for each account (default 7%)
- **Contribution Tracking**: Fixed contributions or percentage-based annual increases

### Projections & Calculations
- **One-Row Quick Start**: Generate full retirement projections from just one year of data
- **Year-Over-Year Growth**: Automatic calculations based on contributions and interest rates
- **Catch-Up Contributions**: Suggested contribution increases at age 50
- **Safe Withdrawal Rate**: "If I Retired This Year" column showing 4% of total balance
- **Contribution Limits**: Warns when projections exceed IRS limits

### Visualization
- **Interactive Charts**: Line graphs showing account growth over time
- **Toggleable Lines**: Show/hide individual accounts or combined total
- **Retirement Highlight**: Target retirement year row highlighted in green
- **Extended Projections**: View projections up to age 65 even if retiring earlier

### Data Management
- **Editable History**: Update past years with actual balances to track real vs projected growth
- **Excel Import/Export**: Import existing spreadsheets or export your data
- **Historical Preservation**: Disabled accounts retain all historical data

### User Experience
- **Mobile Responsive**: Optimized for phones and tablets with smart column visibility
- **Landscape Mode**: More columns visible when device is rotated horizontal
- **Self-Registration**: Simple username/password signup with age tracking
- **Automatic Age Updates**: Your age increments each calendar year

## Tech Stack

- **Frontend**: React with TypeScript
- **Backend**: Node.js with Express
- **Database**: SQLite (development) / PostgreSQL (production)
- **Authentication**: JWT-based
- **Containerization**: Docker (production)

## Quick Start

### Development

```bash
# Clone the repository
git clone https://github.com/sj7trunks/nestplan.git
cd nestplan

# Install and run backend
cd backend
npm install
cp .env.example .env
npm run db:generate
npm run db:push
npm run dev

# Install and run frontend (new terminal)
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:5173` and the backend API at `http://localhost:3001`.

### Production (Docker)

```bash
# Build and run with Docker Compose
docker-compose up --build

# Or build images individually
docker build -f Dockerfile.backend -t nestplan-backend .
docker build -f Dockerfile.frontend -t nestplan-frontend .
```

## Environment Variables

### Backend

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3001` |
| `NODE_ENV` | Environment | `development` |
| `DATABASE_URL` | Database connection string | `sqlite:./dev.db` |
| `JWT_SECRET` | Secret for JWT signing | (required) |
| `JWT_EXPIRY` | Token expiration | `7d` |
| `BASE_PATH` | URL base path for reverse proxy | `/` |

### Frontend

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_API_URL` | Backend API URL | `http://localhost:3001` |
| `REACT_APP_BASE_PATH` | URL base path | `/` |

## Build Instructions

### Prerequisites

- Node.js 18+
- npm or yarn
- Docker and Docker Compose (for production)
- PostgreSQL (for production, or use Docker)

### Building for Development

```bash
# Backend
cd backend
npm install
npm run build      # Compile TypeScript
npm run dev        # Run with hot reload

# Frontend
cd frontend
npm install
npm run build      # Create production build
npm start          # Run development server
```

### Building for Production

```bash
# Using Docker Compose (recommended)
docker-compose up --build -d

# Manual build
cd backend && npm run build
cd frontend && npm run build
```

### Database Setup

**Development (SQLite)**
```bash
cd backend
npm run db:migrate
npm run db:seed    # Optional: seed sample data
```

**Production (PostgreSQL)**
```bash
# Set DATABASE_URL environment variable
export DATABASE_URL=postgresql://user:password@localhost:5432/nestplan

cd backend
npm run db:migrate
```

## Project Structure

```
nestplan/
├── frontend/           # React application
│   ├── src/
│   │   ├── components/ # UI components
│   │   ├── hooks/      # Custom React hooks
│   │   ├── services/   # API client
│   │   ├── context/    # React context providers
│   │   └── utils/      # Helper functions
│   └── public/
├── backend/            # Express API server
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   └── prisma/         # Database schema
├── docker-compose.yml
├── Dockerfile.backend
├── Dockerfile.frontend
└── README.md
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Issues

Found a bug or have a feature request? Please open an issue on [GitHub Issues](https://github.com/sj7trunks/nestplan/issues).

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Author

Created by [@sj7trunks](https://github.com/sj7trunks)
