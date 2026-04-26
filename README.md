# PULSE

A modern cross-platform messaging and banking app built with React Native and Node.js.

## Features

### Messaging
- Real-time 1-on-1 and group chat
- Media sharing (images, files)
- Read receipts and online status
- Push notifications

### Banking / Wallet
- In-app wallet with balance
- Send and receive money to contacts
- Transaction history
- QR code payments

### Auth & Profile
- Phone number registration with OTP
- User profiles with avatars
- Contact sync

## Tech Stack

- **Mobile App**: React Native (iOS + Android)
- **Backend**: Node.js, Express, Socket.io
- **Database**: PostgreSQL + Redis
- **Authentication**: JWT + OTP-based phone auth

## Project Structure

```
pulse/
├── backend/          # Node.js + Express API server
│   ├── src/
│   │   ├── config/       # Database, Redis, app config
│   │   ├── middleware/   # Auth, validation middleware
│   │   ├── models/       # Sequelize models
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── socket/       # Socket.io handlers
│   │   └── utils/        # Helper utilities
│   ├── migrations/       # Database migrations
│   └── package.json
├── mobile/           # React Native app
│   ├── src/
│   │   ├── api/          # API client
│   │   ├── components/   # Reusable UI components
│   │   ├── context/      # React context providers
│   │   ├── navigation/   # React Navigation setup
│   │   ├── screens/      # App screens
│   │   ├── services/     # Socket, storage services
│   │   └── utils/        # Helper utilities
│   └── package.json
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+

### Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npm run migrate
npm run dev
```

### Mobile Setup

```bash
cd mobile
npm install

# iOS
cd ios && pod install && cd ..
npx react-native run-ios

# Android
npx react-native run-android
```

## API Documentation

See [backend/API.md](backend/API.md) for full API documentation.

## License

MIT
