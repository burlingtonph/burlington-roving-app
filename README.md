# Burlington Roving Expenses App

A mobile-first expense tracking application for field workers to log store visits, travel expenses, and generate PDF reports.

## Features

- **Store Visit Tracking**: Log visits with check-in/out times and photos
- **Expense Management**: Track travel expenses with vehicle types, ODO readings, and fare calculations
- **Meal Allowance**: Daily meal allowance tracking (one per day limit)
- **Parking Fees**: Log parking expenses with ₱25 limit
- **PDF Reports**: Generate detailed expense reports filterable by date
- **Backup & Restore**: Export/import data as JSON files
- **Offline Support**: Full SQLite offline-first architecture for mobile
- **Welcome Screen**: First-time user onboarding

## Tech Stack

### Frontend
- **Framework**: React Native with Expo (SDK 53)
- **Navigation**: Expo Router (file-based routing)
- **Database**: 
  - SQLite (expo-sqlite) for mobile - fully offline
  - Backend API fallback for web preview
- **State Management**: React Context
- **UI Components**: React Native core components
- **PDF Generation**: expo-print

### Backend
- **Framework**: FastAPI (Python)
- **Database**: MongoDB with Motor (async driver)
- **API**: RESTful endpoints prefixed with `/api`

## Project Structure

```
app/
├── frontend/
│   ├── app/                    # Expo Router screens
│   │   ├── (tabs)/             # Tab navigation screens
│   │   │   ├── index.tsx       # Home screen
│   │   │   ├── reports.tsx     # PDF reports
│   │   │   └── settings.tsx    # Settings & backup
│   │   ├── new-store-visit.tsx # Create new visit
│   │   ├── store-visit/[id].tsx# Edit visit
│   │   ├── add-expense-modal.tsx
│   │   └── odo-end/            # ODO end entry
│   ├── src/
│   │   ├── services/
│   │   │   └── database.ts     # SQLite + API abstraction
│   │   ├── contexts/
│   │   │   └── WelcomeContext.tsx
│   │   └── hooks/
│   ├── app.json                # Expo configuration
│   └── package.json
├── backend/
│   ├── server.py               # FastAPI application
│   ├── requirements.txt
│   └── .env.example
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.9+
- MongoDB (for backend/web preview)
- Expo CLI (`npm install -g expo-cli`)
- Yarn package manager

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env
# Edit .env with your MongoDB connection string

# Run the server
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
yarn install

# Copy environment file
cp .env.example .env
# Edit .env with your backend URL

# Start Expo development server
yarn expo start
```

### Running on Mobile

1. Install **Expo Go** app on your phone
2. Scan the QR code from the terminal
3. The app will use SQLite for offline-first storage

### Running on Web (Preview)

1. Press `w` in the terminal to open web version
2. Web version uses the backend API (requires MongoDB)

## Building for Production

### Android APK

```bash
cd frontend

# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Build APK
eas build --platform android --profile preview
```

### iOS

```bash
eas build --platform ios
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/settings` | Get app settings |
| PUT | `/api/settings` | Update settings |
| GET | `/api/store-visits` | List store visits |
| POST | `/api/store-visits` | Create store visit |
| GET | `/api/store-visits/{id}` | Get single visit |
| PUT | `/api/store-visits/{id}` | Update visit |
| DELETE | `/api/store-visits/{id}` | Delete visit |
| POST | `/api/store-visits/{id}/expenses` | Add expense |
| PUT | `/api/store-visits/{id}/expenses/{eid}` | Update expense |
| DELETE | `/api/store-visits/{id}/expenses/{eid}` | Delete expense |
| GET | `/api/statistics` | Get expense statistics |
| GET | `/api/backup` | Download backup JSON |
| POST | `/api/restore` | Restore from backup |
| POST | `/api/clear-data` | Clear all data |

## Admin Access

- **Admin Password**: Required to edit Fuel Rate Settings
- Default password is configured in the app

## Database Schema

### StoreVisit
- `id`: UUID
- `store_destination`: String
- `visit_date`: DateTime
- `check_in_time`: DateTime (optional)
- `check_out_time`: DateTime (optional)
- `check_in_photo`: Base64 string (optional)
- `check_out_photo`: Base64 string (optional)
- `meal_allowance`: Float (optional)
- `parking_fee`: Float (optional, max ₱25)
- `is_active`: Boolean
- `expenses`: Array of Expense objects

### Expense
- `id`: UUID
- `visit_id`: UUID (foreign key)
- `photo_base64`: Base64 string
- `from_location`: String
- `to_location`: String
- `vehicle_type`: String
- `fare`: Float (optional)
- `odo_start`: Float (optional)
- `odo_end`: Float (optional)
- `odo_pending`: Boolean

### Settings
- `full_name`: String
- `fuel_rate_per_liter`: Float (default: 80.0)
- `km_per_liter`: Float (default: 25.0)
- `per_km_rate`: Float (calculated)

## License

Private - All rights reserved.
