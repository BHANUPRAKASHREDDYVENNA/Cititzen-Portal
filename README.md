# CivicWorks OTP Backend

A tiny Express server that sends and verifies real SMS OTPs using **Twilio Verify**.
It does not store OTPs itself — Twilio Verify handles generation, expiry, and
attempt-limiting for you, which is why this server is so small.

This backend only does one job: send/verify OTPs. Everything else in CivicWorks
(reports, users, dashboards) still runs entirely in the browser via the app's
existing storage — you're only deploying this piece.

---

## What you need to do (about 15 minutes)

I wrote and tested the code. These three steps need your own accounts and can't
be done on your behalf — they require your billing details and identity
verification.

### 1. Create a Twilio account and a Verify Service

1. Sign up at **https://www.twilio.com/try-twilio** (free trial gives test credit).
2. In the Twilio Console, go to **Verify → Services** and click **Create new Service**.
   Name it something like `CivicWorks`.
3. Copy three values, you'll need them in step 3:
   - **Account SID** (Console dashboard homepage)
   - **Auth Token** (Console dashboard homepage, click "show")
   - **Verify Service SID** (starts with `VA...`, on the Verify Service page you just created)

> **Important — India-specific compliance:** Sending SMS to Indian mobile numbers
> legally requires **DLT (Distributed Ledger Technology) registration** with
> Indian telecom regulator TRAI, regardless of which provider you use (Twilio,
> MSG91, etc.). Twilio's trial mode can send to *your own verified number*
> immediately for testing, but sending to arbitrary Indian numbers in production
> requires completing Twilio's India DLT registration process first — see
> https://www.twilio.com/docs/verify/sms/india-dlt for the exact steps. Budget
> a few extra days for this if you're launching to real users in India.

### 2. Push this code to GitHub

1. Create a new repository on GitHub (e.g. `civicworks-otp-backend`).
2. Upload the files in this folder (`server.js`, `package.json`, `render.yaml`, `.env.example`) to that repo.

### 3. Deploy to Render (free tier)

1. Go to **https://render.com** and sign up / log in.
2. Click **New → Blueprint**, then connect the GitHub repo you just created.
   Render will detect `render.yaml` automatically.
3. When prompted for environment variables, paste in the three Twilio values
   from step 1.
4. Click **Deploy**. Render will give you a URL like:
   `https://civicworks-otp-backend.onrender.com`

### 4. Point the CivicWorks frontend at your backend

Open `civicworks-citizen.html` and `civicworks-officials.html`, find this line
near the top of the `<script>` section:

```js
const OTP_BACKEND_URL = 'https://your-backend-url-here.onrender.com';
```

Replace it with the actual URL Render gave you, in both files. That's it —
OTPs will now be real SMS messages sent through Twilio.

---

## Testing it yourself first

Once deployed, you can sanity-check it with curl before wiring up the frontend:

```bash
# Send an OTP (replace with your own verified number during Twilio trial)
curl -X POST https://your-backend-url.onrender.com/api/otp/send \
  -H "Content-Type: application/json" \
  -d '{"mobile":"9XXXXXXXXX"}'

# Verify the code you received by SMS
curl -X POST https://your-backend-url.onrender.com/api/otp/verify \
  -H "Content-Type: application/json" \
  -d '{"mobile":"9XXXXXXXXX","code":"123456"}'
```

You can also visit `https://your-backend-url.onrender.com/health` in a browser —
it should show `{"ok":true,"twilioConfigured":true}` once your environment
variables are set correctly.

## Notes on the free tier

Render's free web services spin down after inactivity and take ~30-50 seconds
to wake up on the next request — the first OTP request after idle time may be
slow. This is fine for a demo/pitch; for a real production launch you'd want a
paid Render plan (or Railway/Fly.io) so the server stays warm.
