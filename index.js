const express = require('express');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3000;

// Middleware to parse JSON
app.use(express.json());

// ================= Request & Response Logger Middleware =================
app.use((req, res, next) => {
  const start = Date.now();

  // Store original send method to capture response body
  const oldSend = res.send;
  res.send = function (data) {
    console.log(`📤 Response Body:`, data.toString());
    return oldSend.apply(res, arguments);
  };

  console.log(`📥 ${req.method} ${req.originalUrl}`);
  console.log('📄 Headers:', JSON.stringify(req.headers, null, 2));
  if (Object.keys(req.body).length) {
    console.log('📦 Request Body:', JSON.stringify(req.body, null, 2));
  }

  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`✅ Status: ${res.statusCode} | ⏱️ ${duration}ms`);
    console.log('----------------------------------------');
  });

  next();
});

// ================= JWT Middleware =================
const verifyJWT = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = decoded;
    next();
  });
};

// ================= Facebook Webhook =================
// Webhook verification (GET)
app.get('/webhook', (req, res) => {
  const VERIFY_TOKEN = process.env.FB_VERIFY_TOKEN || 'SDJFlkjDYijhkosHDSLFKJSDO232JN21';

  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('✅ Webhook verified successfully!');
      return res.status(200).send(challenge);
    } else {
      return res.sendStatus(403);
    }
  }
});

// Webhook event receiver (POST)
app.post('/webhook', (req, res) => {
  console.log("🚀 Webhook Received Body:", JSON.stringify(req.body, null, 2));

  if (req.body.object) {
    console.log('📩 Webhook Event:', JSON.stringify(req.body, null, 2));
    return res.status(200).send('EVENT_RECEIVED');
  } else {
    return res.sendStatus(404);
  }
});

// ================= Default Route =================
app.get('/', (req, res) => {
  res.send('Hello World from Express!');
});

// ================= Start Server =================
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
