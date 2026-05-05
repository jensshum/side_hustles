# Deploy to Vercel

## 1. Stripe setup
1. Create a product in Stripe Dashboard → Products
2. Set price to $9/month (recurring)
3. Copy the `price_xxx` ID → `STRIPE_PRICE_ID`

## 2. Env vars
Copy `.env.local.example` → `.env.local` and fill in:

| Variable | Where to get it |
|---|---|
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys |
| `STRIPE_SECRET_KEY` | Stripe Dashboard → Developers → API Keys |
| `STRIPE_PRICE_ID` | Stripe Dashboard → Products → your product → price ID |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe Dashboard → Developers → API Keys (publishable) |

## 3. Deploy
```bash
npm i -g vercel
vercel
```
Add the same env vars in Vercel dashboard → Settings → Environment Variables.

## 4. Test locally
```bash
cp .env.local.example .env.local
# fill in values
npm run dev
```
Open http://localhost:3000
