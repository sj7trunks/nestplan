# NestPlan - Retirement Planning Application

## Overview

NestPlan is a retirement planning application that helps users track and project their retirement savings across multiple account types. Users can input starting balances, contribution amounts, and expected interest rates to see year-over-year growth projections with visual graphs.

## Tech Stack

### Frontend
- **Framework**: React (with TypeScript)
- **Styling**: CSS Modules or Tailwind CSS
- **Charts**: Chart.js or Recharts for growth visualizations
- **State Management**: React Context or Redux Toolkit
- **HTTP Client**: Axios or Fetch API

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js (with TypeScript)
- **Authentication**: JWT-based with bcrypt for password hashing
- **Validation**: Joi or Zod for request validation

### Database
- **Development**: SQLite
- **Production**: PostgreSQL
- Use an ORM like Prisma or Knex.js that supports both databases

### Deployment
- **Development**: Run locally without Docker
- **Production**: Docker and Docker Compose
- **Base Path Support**: Application must support configurable base paths (e.g., `/nestplan`) for reverse proxy deployments

## Core Features

### User Authentication
- Self-registration with username/password (no email verification required)
- User profile includes:
  - Username
  - Password (hashed)
  - Current age (integer, increments automatically each calendar year)
  - Target retirement age (optional, for highlighting)
  - Account creation date (to track age increments)
- No admin role needed; users manage their own data

### Account Types
- **Default Account Options** (selectable during signup):
  - 401(k)
  - IRA
  - Roth IRA
  - Brokerage
- **Custom Accounts**: Users can add custom account types (e.g., Cash Balance, HSA)
- **Account Lifecycle**:
  - Users can add new accounts at any time
  - Accounts can be disabled (closed) but historical data is preserved
  - Disabled accounts hidden by default but toggleable in view
  - Each account has its own expected interest rate (default 7%)

### Data Entry

#### Initial Setup (Minimum Required)
Users should be able to generate projections with just one row of data:
- Start year (defaults to current year, can be set to past year for historical data)
- Current age
- For each active account:
  - Starting balance (supports currency format like "$100,000")
  - Annual contribution amount (supports currency format)
  - Expected interest rate (default 7%)
- Optional: yearly contribution increase (fixed $ or %)

#### Per-Year Data Fields
| Field | Description | Editable |
|-------|-------------|----------|
| Year | Calendar year | No (auto-generated) |
| Age | User's age that year | No (calculated) |
| [Account] Starting | Balance at start of year | Yes (all years) |
| [Account] Contrib. | Amount contributed that year | Yes |
| [Account] Calculated | End-of-year balance (hidden by default) | No (calculated) |
| Total | Sum of all account calculated end balances | No (calculated) |
| If Retired | 4% of Total Amount (safe withdrawal rate) | No (calculated) |

#### Growth Rate Indicator
- Starting amounts (year 2+) display an implied growth rate in parentheses
- Formula: `(this year's starting) / (previous year's starting + contribution) - 1`
- Green color for positive rates, red for negative rates
- Example: If previous year had $510k starting + $70k contribution = $580k base, and this year starts at $654,733, shows "(+12.9%)"

#### Contribution Settings
- **Fixed Amount**: Set a specific contribution per year per account
- **Percentage Increase**: Contributions increase by X% annually
- **Contribution Limits**:
  - Support IRS limits for 401(k), IRA, etc.
  - User-defined maximum limits
  - System warns when projections exceed limits

### Calculations

#### Year-Over-Year Growth
```
End Balance = (Starting Amount + Contribution) * (1 + Interest Rate)
```

#### Starting Amount Logic
- For future years: previous year's End Balance
- For historical years: user can override to show actual growth

#### Catch-Up Contributions (Age 50+)
- At age 50, system suggests catch-up contribution amounts
- Example: 401(k) catch-up of $7,500 (2024 limit)
- User confirms whether to apply the increase
- Contribution amount field updates accordingly

#### Safe Withdrawal Rate
```
If I Retired This Year = Total Amount * 0.04
```

### Visualization

#### Growth Chart
- Line chart showing account balances over time
- Located at top of the data view
- Toggle options:
  - Individual account lines (one per account type)
  - Combined total line
  - User can show/hide any line

#### Data Table
- Spreadsheet-style view of all years
- Target retirement year row highlighted in **green**
- If retirement age < 65, show projections up to age 65
- Columns for disabled accounts hidden by default (toggleable)

### Mobile Responsiveness

The application must be fully usable on mobile devices with smart column management:

#### Portrait Mode (Limited Columns)
Display only essential columns:
- Year
- Age
- Total Amount
- If I Retired This Year

#### Landscape Mode (Expanded Columns)
Show additional columns when device is rotated:
- All portrait columns plus:
- Individual account end balances
- Contribution amounts (if space permits)

#### Responsive Behaviors
- **Breakpoints**:
  - Mobile portrait: < 480px width
  - Mobile landscape: 480px - 768px width
  - Tablet: 768px - 1024px width
  - Desktop: > 1024px width
- **Touch-friendly**: Larger tap targets for editable cells
- **Swipe gestures**: Optional horizontal scroll for full table on mobile
- **Chart scaling**: Charts resize appropriately and remain readable
- **Column toggle**: User can manually show/hide columns regardless of screen size

### Import/Export

#### Excel Import
- Accept .xlsx files matching the data structure
- Map columns to account types
- Handle missing years by interpolation or prompting user

#### Excel Export
- Export current projections to .xlsx
- Include all years, all accounts, all calculated fields
- Format similar to the input spreadsheet

### Historical Data

#### Past Years (Editable)
- Users can edit Starting Amount and End Amount for past years
- This allows recording actual performance vs projected
- System calculates implied interest rate from actuals

#### Interest Rate Override
- Each account has a default expected interest rate
- Rate changes apply to current year forward only
- Past years maintain their recorded/calculated rates

## Data Models

### User
```
- id: UUID
- username: string (unique)
- passwordHash: string
- currentAge: integer
- birthYear: integer (calculated from age at registration)
- targetRetirementAge: integer (optional)
- createdAt: timestamp
- updatedAt: timestamp
```

### Account
```
- id: UUID
- userId: UUID (foreign key)
- name: string (e.g., "401(k)", "Roth IRA")
- type: enum (401K, IRA, ROTH_IRA, BROKERAGE, CUSTOM)
- expectedInterestRate: decimal (default 0.07)
- contributionAmount: decimal
- contributionIncreaseType: enum (FIXED, PERCENTAGE)
- contributionIncreaseValue: decimal
- contributionLimit: decimal (optional)
- isActive: boolean (default true)
- createdAt: timestamp
- updatedAt: timestamp
```

### YearlyData
```
- id: UUID
- userId: UUID (foreign key)
- accountId: UUID (foreign key)
- year: integer
- startingAmount: decimal
- contributionAmount: decimal
- endAmount: decimal
- interestRate: decimal (actual or projected)
- isProjected: boolean
- createdAt: timestamp
- updatedAt: timestamp
```

### ContributionLimit (Reference Table)
```
- id: UUID
- accountType: enum
- year: integer
- standardLimit: decimal
- catchUpLimit: decimal (for age 50+)
- catchUpAge: integer (default 50)
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new user
- `POST /api/auth/login` - Login and receive JWT
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/me` - Update user profile (age, retirement age)

### Accounts
- `GET /api/accounts` - List user's accounts
- `POST /api/accounts` - Create new account
- `PUT /api/accounts/:id` - Update account settings
- `DELETE /api/accounts/:id` - Disable (soft delete) account

### Yearly Data
- `GET /api/years` - Get all yearly projections
- `GET /api/years/:year` - Get specific year data
- `PUT /api/years/:year` - Update year data (for historical edits)
- `POST /api/years/generate` - Generate projections from current data

### Import/Export
- `POST /api/import/excel` - Import from Excel file
- `GET /api/export/excel` - Export to Excel file

## Environment Variables

```env
# Server
PORT=3001
NODE_ENV=development|production
BASE_PATH=/nestplan  # Optional, for reverse proxy

# Database
DATABASE_URL=sqlite:./dev.db  # Development
DATABASE_URL=postgresql://user:pass@host:5432/nestplan  # Production

# Authentication
JWT_SECRET=your-secret-key
JWT_EXPIRY=7d

# Feature Flags
ENABLE_REGISTRATION=true
```

## Project Structure

```
nestplan/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   ├── Chart/
│   │   │   ├── DataTable/
│   │   │   └── Layout/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── context/
│   │   ├── types/
│   │   └── utils/
│   ├── public/
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── prisma/
│   │   └── schema.prisma
│   └── package.json
├── docker-compose.yml
├── Dockerfile.frontend
├── Dockerfile.backend
└── README.md
```

## Development Workflow

### Local Development
```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (separate terminal)
cd frontend
npm install
npm start
```

### Production Build
```bash
docker-compose up --build
```

## Key Implementation Notes

1. **Age Increment**: User's age should automatically increment on January 1st each year based on their birth year (calculated from initial age at registration).

2. **One-Row Quick Start**: Users can input just one year's data with contribution amounts and interest rates, and the system generates all future projections.

3. **Catch-Up Logic**: At age 50, display a notification/suggestion about catch-up contributions. Pre-fill the suggested increase but require user confirmation.

4. **Green Highlight**: Target retirement year row should have a distinct green background color that's clearly visible but doesn't affect text readability.

5. **Interest Rate Propagation**: When a user changes an account's expected interest rate, recalculate all future (projected) years but don't touch historical data.

6. **Disabled Accounts**: When an account is disabled, stop showing it in new projections but preserve all historical data. Add a toggle to show/hide disabled account columns.

7. **Excel Compatibility**: The export should produce a file visually similar to the reference spreadsheet, with the same column structure and formatting.

8. **Mobile-First Design**: Use CSS media queries or a responsive framework to detect orientation changes. Store user's column visibility preferences in localStorage so they persist across sessions.

9. **Retirement Year Visibility**: The green-highlighted retirement year should always be visible and easy to find, especially on mobile. Consider a "jump to retirement year" button on mobile views.

10. **Editable Starting Amounts**: All years' starting amounts are editable. When a user updates a starting amount:
    - The year is marked as non-projected (historical)
    - The calculated end amount is automatically recalculated
    - All future year projections are regenerated

11. **Column Toggle**: Users can show/hide any column via the "Columns" button. The "Calculated" columns for each account are hidden by default but can be enabled.

12. **Import/Export**:
    - Export creates columns: Year, Age, [Account] Starting, [Account] Contribution, [Account] End, Total Amount, If I Retired This Year
    - Import parses these columns and creates/updates accounts as needed
    - After import, projections are automatically regenerated

13. **Currency Input**: Account setup form accepts currency-formatted values (e.g., "$100,000" or "100000") for starting balances and contributions.

14. **Consistent Cell Styling**: All table cells use consistent padding via the `.cell-value` CSS class to prevent visual misalignment between editable and non-editable cells.
