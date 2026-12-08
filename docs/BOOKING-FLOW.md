# Booking flow — how it works and how to test it

## The flow

```
1. GET  /api/search/hotels     → hotel list (catalogue)
2. POST /hotels/rates          → live rates, room types, offerId
3. POST /api/checkout/prebook  → prebookId + transactionId + secretKey
4. Stripe Payment Element      → the guest pays (client side)
5. POST /api/checkout/book     → confirmed booking
```

Step 3 and step 5 are separate because the spec requires them to be:
the payment sits between them.

## Why the session is persisted before the redirect

From the Nuitee Connect documentation:

> "Each prebook call generates a new transactionId and prebookId, so it is
> important that you save the transactionId sent to the payment SDK and its
> corresponding prebookId as you will not be able to get them back. In the case
> of a lost booking, the payment hold will stay for 1-2 business days before
> being released."

`POST /api/checkout/prebook` therefore writes the whole session to the
database before it returns. The client never sees the transactionId logic —
it only receives what it needs to mount the payment form.

## Idempotency

`clientReference` is the idempotency key. The spec says:

> "An optional client-defined reference ID acts as an idempotency key to
> prevent duplicate bookings. If a booking already exists with the same client
> reference, the API will return a 4005 error."

Our behaviour:

| Situation | Response |
| --- | --- |
| Same `clientReference`, session exists | Returns the stored session (`reused: true`) |
| Same `clientReference`, booking confirmed | Returns the existing booking (`alreadyBooked: true`) |
| Nuitee answers 4005 | Returns the existing booking, HTTP 409 |

## Error handling on book

| Code | Meaning | What we do |
| --- | --- | --- |
| 409 | Another request is already booking this prebook | Do **not** retry, do **not** refund. Return `pollForBooking: true`. |
| 410 | The rate expired or the room is gone | The prebook is dead. Return `shouldRefund: true`. |
| 503 | The booking could not be processed | Retryable with the **same** prebook id. |
| 4005 | Duplicate client reference | Return the existing booking. |
| 429 | Rate limit | The client layer retries with `Retry-After` or exponential backoff. |

## Testing the payment step

The payment must be confirmed by Stripe between the prebook and the book.
Calling `POST /rates/book` before that returns:

```json
{ "error": { "code": 2014, "message": "booking incomplete" } }
```

That is the expected behaviour, not a bug — the transaction has not been paid.

### In a browser (the supported path)

The Payment Element is the surface Stripe supports for a publishable key.
Run the app, open a hotel, and complete the form with the sandbox card:

| Field | Value |
| --- | --- |
| Number | `4242424242424242` |
| Expiry | any future date |
| CVC | any 3 digits |

### Why `curl` against Stripe does not work

Attempting to confirm the PaymentIntent directly with `curl` and a publishable
key fails with:

```
unsupported_publishable_key_tokenization_surface
```

Stripe does not allow raw tokenization through a publishable key on this
account — the tokenization surface must be enabled in the Stripe dashboard.
This is a Stripe account setting, not a code issue. The Payment Element path
is unaffected.

## Sandbox availability

The Nuitee sandbox has limited inventory. A prebook can fail with:

```json
{ "error": { "code": 2001, "message": "no availability found" } }
```

This is a business answer, not an error — the offer was consumed or the dates
have no inventory. Our client surfaces it as `noAvailability: true` so the UI
can say "no rooms available" instead of "something went wrong".

Offers are consumed quickly: fetch fresh rates before each prebook attempt.
