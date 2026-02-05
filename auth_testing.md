# Auth-Gated App Testing Playbook

## Step 1: Create Test User & Session
```bash
mongosh --eval "
use('test_database');
var visitorId = 'user_' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: visitorId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  picture: 'https://via.placeholder.com/150',
  created_at: new Date()
});
db.game_progress.insertOne({
  user_id: visitorId,
  coins: 1000,
  total_taps: 500,
  level: 5,
  experience: 200,
  coins_per_tap: 2,
  tap_multiplier: 1.2,
  active_boosts: [],
  permanent_upgrades: {},
  last_updated: new Date()
});
db.user_sessions.insertOne({
  user_id: visitorId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
print('User ID: ' + visitorId);
"
```

## Step 2: Test Backend API
```bash
# Test auth endpoint
curl -X GET "http://localhost:8001/api/auth/me" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Test game progress
curl -X GET "http://localhost:8001/api/game/progress" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Test tap
curl -X POST "http://localhost:8001/api/game/tap" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN" \
  -d '{"tap_count": 10}'

# Test missions
curl -X GET "http://localhost:8001/api/missions" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Test boosts
curl -X GET "http://localhost:8001/api/boosts" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Test leaderboard
curl -X GET "http://localhost:8001/api/leaderboard" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"
```

## Step 3: Browser Testing
```javascript
// Set cookie and navigate
await page.context.add_cookies([{
    "name": "session_token",
    "value": "YOUR_SESSION_TOKEN",
    "domain": "localhost",
    "path": "/",
    "httpOnly": true,
    "secure": false,
    "sameSite": "Lax"
}]);
await page.goto("http://localhost:3000");
```

## Checklist
- [ ] User document has `user_id` field
- [ ] Session `user_id` matches `users.user_id` exactly
- [ ] All queries exclude `_id` with `{"_id": 0}`
- [ ] API returns user data (not 401/404)
- [ ] Game loads without redirect to login
- [ ] Taps work and update coins
- [ ] Missions display correctly
- [ ] Leaderboard loads
