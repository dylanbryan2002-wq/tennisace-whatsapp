# Tennisace WhatsApp Demo

AI-powered WhatsApp assistant for tennis coaches. Built with Express, WhatsApp Cloud API, and Claude (Anthropic).

## Deploy to Railway

1. Push this repo to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub repo
3. Add these environment variables in Railway:

| Variable | Value |
|----------|-------|
| `WHATSAPP_ACCESS_TOKEN` | From Meta Developer Dashboard → API Setup |
| `WHATSAPP_VERIFY_TOKEN` | `tennisace_verify_2026` (or any string you choose) |
| `WHATSAPP_PHONE_NUMBER_ID` | From Meta Developer Dashboard → API Setup |
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `PORT` | `3000` |

4. Railway will auto-deploy and give you a URL like `https://your-app.up.railway.app`

## Configure Meta Webhook

1. Go to Meta Developer Dashboard → Your App → Configuration
2. **Callback URL**: `https://your-app.up.railway.app/webhook`
3. **Verify token**: `tennisace_verify_2026` (must match your env var)
4. Click "Verify and save"
5. Subscribe to the **messages** webhook field

## Test It

Send a WhatsApp message to your test number and Ace will reply!
