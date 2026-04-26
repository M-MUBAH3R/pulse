# PULSE API Documentation v2.0

Base URL: `http://localhost:3000/api`

## Authentication

### Send OTP
`POST /auth/send-otp`
```json
{ "phone": "+1234567890" }
```
Dev mode OTP: `123456`

### Verify OTP
`POST /auth/verify-otp`
```json
{ "phone": "+1234567890", "otp": "123456" }
```
Returns: `{ token, user }`

### Get Profile
`GET /auth/me` (Auth required)

### Update Profile
`PUT /auth/profile` (Auth required)
```json
{ "name": "John", "about": "Hey there!", "avatar": "url" }
```

### Update Privacy Settings
`PUT /auth/privacy` (Auth required)
```json
{
  "privacyLastSeen": "everyone|contacts|nobody",
  "privacyProfilePhoto": "everyone|contacts|nobody",
  "privacyAbout": "everyone|contacts|nobody",
  "privacyReadReceipts": true|false
}
```

### Update Push Token
`PUT /auth/push-token` (Auth required)
```json
{ "token": "push-token-string" }
```

### Enable Biometric Auth
`POST /auth/biometric/enable` (Auth required)
```json
{ "publicKey": "biometric-public-key" }
```

### Disable Biometric Auth
`POST /auth/biometric/disable` (Auth required)

### Change PIN
`PUT /auth/pin` (Auth required)
```json
{ "currentPin": "1234", "newPin": "5678" }
```

---

## Users

### Search Users
`GET /users/search?q=query` (Auth required)
Returns up to 20 matching users by name or phone.

### Get User Profile
`GET /users/:userId` (Auth required)

---

## Chats

### Get All Chats
`GET /chats?page=1` (Auth required)

### Create Private Chat
`POST /chats/private` (Auth required)
```json
{ "targetUserId": "uuid" }
```

### Create Group Chat
`POST /chats/group` (Auth required)
```json
{ "name": "Group Name", "description": "optional", "memberIds": ["uuid1", "uuid2"] }
```

### Get Messages
`GET /chats/:chatId/messages?page=1` (Auth required)

### Send Message
`POST /chats/:chatId/messages` (Auth required)
```json
{
  "content": "Hello!",
  "type": "text|image|file|audio|video|voice|location|contact|sticker",
  "mediaUrl": "optional",
  "replyToId": "optional-message-id",
  "duration": 0,
  "fileName": "optional",
  "fileSize": 0,
  "mimeType": "optional",
  "thumbnailUrl": "optional"
}
```

### Edit Message
`PUT /chats/messages/:messageId` (Auth required)
```json
{ "content": "edited text" }
```
Edit window: 15 minutes after sending.

### Delete Message
`DELETE /chats/messages/:messageId?forEveryone=true` (Auth required)
Delete-for-everyone window: 1 hour.

### Forward Message
`POST /chats/messages/:messageId/forward` (Auth required)
```json
{ "toChatId": "uuid" }
```

### React to Message
`POST /chats/messages/:messageId/react` (Auth required)
```json
{ "emoji": "❤️" }
```
Toggle behavior: sending same emoji again removes the reaction.

### Star Message
`POST /chats/messages/:messageId/star` (Auth required)

### Add Group Members
`POST /chats/:chatId/members` (Auth required, admin only)
```json
{ "memberIds": ["uuid1", "uuid2"] }
```

### Remove Group Member
`DELETE /chats/:chatId/members/:memberId` (Auth required, admin only)

### Promote to Admin
`POST /chats/:chatId/members/:memberId/promote` (Auth required, admin only)

### Update Group Info
`PUT /chats/:chatId/info` (Auth required, admin only)
```json
{ "name": "New Name", "description": "New desc", "avatar": "url" }
```

### Leave Group
`POST /chats/:chatId/leave` (Auth required)

### Mute Chat
`POST /chats/:chatId/mute` (Auth required)

---

## Wallet (Secured)

All wallet transactions require PIN verification and pass through fraud detection.

### Get Balance
`GET /wallet/balance` (Auth required)
Returns: balance, daily limit, daily spent, tier, KYC status, frozen status.

### Setup Wallet PIN
`POST /wallet/setup-pin` (Auth required)
```json
{ "pin": "1234" }
```
PIN must be 4-6 digits. Required before any transaction.

### Send Money
`POST /wallet/send` (Auth required)
```json
{
  "receiverId": "uuid",
  "amount": 50.00,
  "note": "For lunch",
  "pin": "1234"
}
```
Security checks:
- PIN verification
- Daily spending limit ($5,000)
- Per-transaction limit ($2,000)
- Fraud detection (suspicious activity scoring)
- Wallet frozen check

### Get Transactions
`GET /wallet/transactions?page=1&type=transfer&status=completed&startDate=2024-01-01&endDate=2024-12-31` (Auth required)

### Deposit
`POST /wallet/deposit` (Auth required)
```json
{ "amount": 100.00 }
```

### Create Payment Request
`POST /wallet/request` (Auth required)
```json
{ "payerId": "uuid", "amount": 25.00, "note": "Split dinner" }
```

### Get Payment Requests
`GET /wallet/requests?type=received|sent&page=1` (Auth required)

### Respond to Payment Request
`POST /wallet/requests/:requestId/respond` (Auth required)
```json
{ "action": "accept|decline", "pin": "1234" }
```

### Get Statement
`GET /wallet/statement?startDate=2024-01-01&endDate=2024-12-31` (Auth required)

### Freeze Wallet
`POST /wallet/freeze` (Auth required)
```json
{ "reason": "Suspicious activity detected" }
```

### Update Limits
`PUT /wallet/limits` (Auth required)
```json
{ "dailyLimit": 10000, "perTransactionLimit": 5000 }
```

---

## Status / Stories

### Create Status
`POST /status` (Auth required)
```json
{
  "type": "text|image|video",
  "content": "Hello world!",
  "mediaUrl": "optional",
  "backgroundColor": "#6C63FF",
  "caption": "optional"
}
```
Statuses auto-expire after 24 hours.

### Get My Statuses
`GET /status/mine` (Auth required)

### Get Contact Statuses
`GET /status/contacts` (Auth required)

### View Status
`POST /status/:statusId/view` (Auth required)

### Delete Status
`DELETE /status/:statusId` (Auth required)

---

## Calls

### Initiate Call
`POST /calls/initiate` (Auth required)
```json
{ "receiverId": "uuid", "type": "voice|video" }
```

### Answer Call
`PUT /calls/:callId/answer` (Auth required)

### Decline Call
`PUT /calls/:callId/decline` (Auth required)

### End Call
`PUT /calls/:callId/end` (Auth required)

### Call History
`GET /calls/history?page=1` (Auth required)

---

## Contacts

### Get Contacts
`GET /contacts` (Auth required)

### Add Contact
`POST /contacts` (Auth required)
```json
{ "phone": "+1234567890", "nickname": "optional" }
```

### Block Contact
`POST /contacts/:contactId/block` (Auth required)

### Unblock Contact
`POST /contacts/:contactId/unblock` (Auth required)

### Delete Contact
`DELETE /contacts/:contactId` (Auth required)

---

## Real-time Events (Socket.io)

Connect with JWT token in auth handshake.

### Message Events
- `message:send` → `message:new`
- `message:edit` → `message:edited`
- `message:delete` → `message:deleted`
- `message:react` → `message:reaction`
- `message:read` → read receipt

### Typing Events
- `typing:start` / `typing:stop`

### Call Signaling
- `call:initiate` → `call:incoming`
- `call:answer` → `call:answered`
- `call:decline` → `call:declined`
- `call:end` → `call:ended`

### WebRTC Signaling
- `webrtc:offer` / `webrtc:answer` / `webrtc:ice-candidate`

### Payment Events
- `payment:sent` → `payment:received`
- `payment:request` → `payment:requested`

### Presence
- `user:online` / `user:offline`

---

## Security Features

### Fraud Detection
Transactions are analyzed in real-time with risk scoring:
- Rapid transactions (5+ in 10 min): +30 points
- High amount ($1000+): +20 points
- New account large transfer: +40 points
- Unusual hours (1-5 AM): +15 points
- Multiple recipients (5+ in 30 min): +25 points

Score 50+: Transaction flagged for review
Score 80+: Transaction blocked

### Account Security
- Account lockout after 5 failed PIN attempts (30 min)
- Wallet freezing capability
- Audit logging for all sensitive operations
- Rate limiting on auth and wallet endpoints
- Security headers (HSTS, XSS protection, etc.)

### Wallet Tiers
- **Basic**: Default tier
- **Standard**: Higher limits after KYC
- **Premium**: Maximum limits with full verification
