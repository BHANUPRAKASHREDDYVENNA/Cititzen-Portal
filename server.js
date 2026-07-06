const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// ---- Twilio client setup ----
const twilio = require('twilio');
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

if (!accountSid || !authToken || !verifyServiceSid) {
  console.warn(
    '⚠️  Missing Twilio environment variables. Set TWILIO_ACCOUNT_SID, ' +
    'TWILIO_AUTH_TOKEN, and TWILIO_VERIFY_SERVICE_SID before sending real OTPs.'
  );
}
const client = accountSid && authToken ? twilio(accountSid, authToken) : null;

// Converts a 10-digit Indian mobile number (or one already in E.164) to E.164 format
function toE164(mobile) {
  const digits = String(mobile).replace(/\D/g, '');
  if (digits.length === 10) return '+91' + digits;
  if (digits.length === 12 && digits.startsWith('91')) return '+' + digits;
  if (String(mobile).startsWith('+')) return mobile;
  return '+' + digits;
}

// ---- Send OTP ----
app.post('/api/otp/send', async (req, res) => {
  try {
    if (!client || !verifyServiceSid) {
      return res.status(500).json({ error: 'Server is not configured with Twilio credentials yet.' });
    }
    const { mobile } = req.body;
    if (!mobile) return res.status(400).json({ error: 'Mobile number is required.' });

    const phone = toE164(mobile);
    const verification = await client.verify.v2
      .services(verifyServiceSid)
      .verifications.create({ to: phone, channel: 'sms' });

    res.json({ status: verification.status }); // "pending"
  } catch (err) {
    console.error('Send OTP error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to send OTP.' });
  }
});

// ---- Verify OTP ----
app.post('/api/otp/verify', async (req, res) => {
  try {
    if (!client || !verifyServiceSid) {
      return res.status(500).json({ error: 'Server is not configured with Twilio credentials yet.' });
    }
    const { mobile, code } = req.body;
    if (!mobile || !code) return res.status(400).json({ error: 'Mobile number and code are required.' });

    const phone = toE164(mobile);
    const check = await client.verify.v2
      .services(verifyServiceSid)
      .verificationChecks.create({ to: phone, code });

    res.json({ valid: check.status === 'approved' });
  } catch (err) {
    console.error('Verify OTP error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to verify OTP.' });
  }
});

// ---- Health check ----
app.get('/health', (req, res) => {
  res.json({ ok: true, twilioConfigured: Boolean(client && verifyServiceSid) });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`CivicWorks OTP backend running on port ${PORT}`));
