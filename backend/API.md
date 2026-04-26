# PULSE API Documentation

Base URL: `http://localhost:3000/api`

## Authentication

### Send OTP
```
POST /auth/send-otp
Body: { "phone": "+1234567890" }
Response: { "message": "OTP sent successfully" }
```

### Verify OTP
```
POST /auth/verify-otp
Body: { "phone": "+1234567890", "otp": "123456" }
Response: { "token": "jwt_token", "user": {...}, "isNewUser": true }
```
> Dev mode: Use OTP `123456` for any phone number.

### Get Profile
```
GET /auth/me
Headers: Authorization: Bearer <token>
Response: { "user": {...} }
```

### Update Profile
```
PUT /auth/profile
Headers: Authorization: Bearer <token>
Body: { "name": "John", "about": "Hello!" }
Response: { "user": {...} }
```

## Chats

### List Chats
```
GET /chats?page=1
Headers: Authorization: Bearer <token>
Response: { "chats": [...] }
```

### Create Private Chat
```
POST /chats/private
Headers: Authorization: Bearer <token>
Body: { "targetUserId": "uuid" }
Response: { "chat": {...} }
```

### Create Group Chat
```
POST /chats/group
Headers: Authorization: Bearer <token>
Body: { "name": "Group Name", "description": "...", "memberIds": ["uuid1", "uuid2"] }
Response: { "chat": {...} }
```

### Get Messages
```
GET /chats/:chatId/messages?page=1
Headers: Authorization: Bearer <token>
Response: { "messages": [...] }
```

### Send Message (HTTP)
```
POST /chats/:chatId/messages
Headers: Authorization: Bearer <token>
Body: { "content": "Hello!", "type": "text" }
Response: { "message": {...} }
```

## Wallet

### Get Balance
```
GET /wallet/balance
Headers: Authorization: Bearer <token>
Response: { "balance": 100.00, "currency": "USD" }
```

### Send Money
```
POST /wallet/send
Headers: Authorization: Bearer <token>
Body: { "receiverId": "uuid", "amount": 25.00, "note": "Coffee" }
Response: { "transaction": {...} }
```

### Get Transactions
```
GET /wallet/transactions?page=1
Headers: Authorization: Bearer <token>
Response: { "transactions": [...] }
```

### Deposit
```
POST /wallet/deposit
Headers: Authorization: Bearer <token>
Body: { "amount": 100.00 }
Response: { "balance": 200.00, "transaction": {...} }
```

## Contacts

### List Contacts
```
GET /contacts
Headers: Authorization: Bearer <token>
Response: { "contacts": [...] }
```

### Add Contact
```
POST /contacts/add
Headers: Authorization: Bearer <token>
Body: { "phone": "+1234567890", "nickname": "John" }
Response: { "contact": {...} }
```

### Sync Contacts
```
POST /contacts/sync
Headers: Authorization: Bearer <token>
Body: { "phones": ["+1234567890", "+0987654321"] }
Response: { "users": [...] }
```

### Block/Unblock Contact
```
PUT /contacts/:contactId/block
Headers: Authorization: Bearer <token>
Response: { "contact": {...} }
```

### Remove Contact
```
DELETE /contacts/:contactId
Headers: Authorization: Bearer <token>
Response: { "message": "Contact removed" }
```

## Socket.io Events

### Connection
```javascript
const socket = io('http://localhost:3000', {
  auth: { token: 'jwt_token' }
});
```

### Client Events (emit)
- `message:send` - `{ chatId, content, type }`
- `typing:start` - `{ chatId }`
- `typing:stop` - `{ chatId }`
- `message:read` - `{ chatId, messageId }`
- `chat:join` - `{ chatId }`

### Server Events (listen)
- `message:new` - `{ message: {...} }`
- `typing:start` - `{ chatId, userId, userName }`
- `typing:stop` - `{ chatId, userId }`
- `message:read` - `{ chatId, userId, messageId }`
- `user:online` - `{ userId }`
- `user:offline` - `{ userId }`
- `error` - `{ message: string }`

## Health Check
```
GET /api/health
Response: { "status": "ok", "app": "PULSE", "version": "1.0.0" }
```
