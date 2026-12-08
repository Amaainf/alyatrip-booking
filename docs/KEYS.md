# Where each Nuitee Connect key goes

The four keys you have from the dashboard are **not interchangeable**. Getting
this wrong leaks a secret or breaks payments.

| Key | Where it goes | Can it be public? |
| --- | --- | --- |
| **Sandbox key** (`sand_...`) | Server only — `LITEAPI_API_KEY` | ❌ Never expose |
| **Secure auth public key** | Server only — `LITEAPI_PUBLIC_KEY` + `LITEAPI_HMAC_SECRET` | ❌ Never expose |
| **Stripe publishable key** (`pk_test_...`) | Browser — `NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY` | ✅ Yes, by design |
| **Payment SDK key** | Server only — `LITEAPI_PAYMENT_SDK_KEY` | ❌ Never expose |

## The rules

**1. The API key never reaches the browser.**
Every call to `api.liteapi.travel` goes through a Next.js route handler. The
browser calls `/api/hotels/search`, the route handler calls Nuitee with the key
in the `X-API-Key` header.

```
Browser ──► /api/hotels/search ──► Nuitee API
             (reads LITEAPI_API_KEY)
```

**2. The Stripe publishable key is the only one that ships to the browser.**
It is designed to be public — it can only create payment elements, never move
money. Nuitee holds the Stripe account and creates the PaymentIntent, so you
never need a Stripe secret key on your side.

**3. The publishable key and the API key must match environments.**
A `secretKey` produced with a sandbox API key can only be confirmed with the
sandbox publishable key. Mixing them is the #1 cause of Stripe's
`resource_missing` / "No such payment_intent" errors.

| API key | Publishable key |
| --- | --- |
| `sand_...` | `pk_test_...` |
| `prod_...` | `pk_live_...` |

## Secure auth (HMAC)

Instead of sending the private API key on every request, sign it:

```ts
const timestamp = Math.floor(Date.now() / 1000);
const signature = crypto
  .SHA512(`${privateApiKey}${publicApiKey}${timestamp}`)
  .toString(crypto.enc.Hex);

const authHeaderValue =
  `PublicKey=${publicApiKey},Signature=${signature},Timestamp=${timestamp}`;
// Authorization: <authHeaderValue>
```

The private key never leaves your server, and the timestamp blocks replay
attacks.

## Local setup

```bash
cp .env.example .env.local
# then fill in the values
```

`.env.local` is gitignored. Never commit real keys.

## Rotating the keys later

Nothing is hardcoded — every key is read from the environment at runtime, so
you can swap them whenever you are ready. There is no code change.

**Sandbox → production**

1. Copy your production key from https://connect.nuitee.com/apikeys into
   `LITEAPI_PROD_API_KEY`.
2. Copy the production publishable key into
   `NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY_LIVE`.
3. Set the environment selector (sandbox / production) in the admin panel or
   via `?env=production`.

**Both environments must move together.** A `pk_live_` key with a `sand_`
API key (or the reverse) breaks the payment step with a Stripe
`resource_missing` error.

**After rotating a key**

```bash
# The Next.js dev server must be restarted to pick up .env changes
npm run dev
```

On Hostinger, the environment variables live in **hPanel → your app →
Configuration → Environment variables**. Saving them restarts the app.

**Checklist before going live**

- [ ] `LITEAPI_API_KEY` still points at sandbox during development
- [ ] Production API key added to `LITEAPI_PROD_API_KEY`
- [ ] `NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY_LIVE` set to `pk_live_…`
- [ ] The publishable key matches the API key environment
- [ ] `NEXT_PUBLIC_APP_URL` points at the real domain (used as the Stripe
      `return_url`)
- [ ] The live key never appears in a `NEXT_PUBLIC_` variable


## The booking + payment flow

The client secret and transaction ID are the two values you must never lose —
they cannot be retrieved later.

```
1. POST /rates/prebook      { offerId, usePaymentSdk: true }
   → prebookId, transactionId, secretKey, price, currency

2. Stripe Payment Element   (browser, publishable key + secretKey)
   → user pays

3. POST /rates/book          { prebookId, transactionId, holder, guests, payment }
   → bookingId
```

> **Warning:** each prebook call generates a new `prebookId` + `transactionId`
> pair. If they are lost after a successful payment, the booking cannot be
> finalized and the payment hold is released after 1–2 business days. Persist
> them in the database before redirecting the user to Stripe.
