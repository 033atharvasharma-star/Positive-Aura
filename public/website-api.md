# AuraOS website API v1

Keep your existing website, DNS and email. Send events from a trusted backend or serverless function to `POST https://api.aura6media.com/api/v1/intake`. This API only creates records. It never returns customer lists, availability or payment details.

## Connect one website

1. Download auraos-connector.mjs from Revenue Desk → Website integrations → Manage website API. Review the file and place it outside your site's public directory. Use a supported Node.js release with Node 20+ APIs. No npm packages required.
2. Run `node auraos-connector.mjs init` on a trusted machine. Put the generated AURAOS_PRIVATE_KEY value in the website server's secret manager. Restrict access to the generated file and remove it securely after importing. Never share the file or put the private key in Git, a form, logs, browser JavaScript or a VITE_ variable.
3. The verified workspace owner enters the hostname and the 43-character **public** key under Website integrations. Leave confirmed bookings unchecked for public forms. The hostname is a label. The key identifies the sender and the connection determines the workspace.
4. Copy the displayed connection ID to AURAOS_CONNECTION_ID on that same server. Restart the server with both variables. Use separate keys per business. For multiple sites choose credentials from trusted server configuration, never from a visitor's inputs.
5. Submit a test enquiry with a unique ID and find it under Enquiries in the correct dashboard. Check the website entry in its timeline. This consumes one enquiry. Repeat with the same ID and data to check deduplication.

## Server example

```js
import { randomUUID } from 'node:crypto'
import { sendEvent } from './auraos-connector.mjs'

// Generate once when saving the submission. Persist both fields in a durable queue.
const job = {
  id: randomUUID(),
  event: {
    kind: 'enquiry', name: 'Test Guest', email: 'guest@example.org',
    service: 'Consultation', message: 'Please send details.'
  }
}
// A worker delivers this saved job. Reuse job.id on every retry.
const receipt = await sendEvent(job.event, job.id)
```

Validate and rate-limit your own form, add spam protection and obtain permission to use customer details. Build the event from explicitly selected fields. Never sign arbitrary visitor JSON or expose a signing endpoint. Set kind on the server. Confirmed bookings must come from a trusted scheduling system after it checks availability and calculates the amount. AuraOS imports records and does not lock calendar slots or collect payments.

## Event fields

- All events require name and service (1–120 characters each), plus email (up to 254) or phone (7–15 digits, optional leading +). Optional message up to 2,000 characters. Contact consent defaults to Unknown. Extra fields including workspaceId are rejected.
- `enquiry` creates a new enquiry. Use a service name or general topic.
- `appointment` also creates a Requested appointment. Include an exact configured service and future `at` with seconds and timezone, e.g. `2030-06-15T14:30:00+05:30`.
- `booking` also requires owner permission, `at`, a configured service, workspace `currency` e.g. INR and integer `amountMinor` from 0 to 999999999. For ₹500 send 50000. Creates a Confirmed appointment and counts toward booking value. A different event ID always creates another enquiry. To confirm an existing request, update it in the dashboard.

## Other languages and retries

Send a compact signed JWT as the entire HTTPS body with Content-Type application/jwt (max 16 KiB). Use a maintained JOSE library. The Ed25519 public key is the base64url JWK x coordinate. Use exactly these protected headers and claims.

- alg EdDSA, typ auraos-intake+jwt, kid connection ID
- iss connection ID, aud https://api.aura6media.com/api/v1/intake, jti lowercase UUID v4, iat current UTC Unix seconds, exp iat + 90 seconds (120 maximum), event as above

The payload is signed and readable. Never log tokens or contact data. Keep server time synchronized. Each retry signs the same saved event and ID with a fresh timestamp. Deduplication applies per connection across key rotations. Keep one connection per event stream.

- 201 accepted or 200 duplicate returns eventId, accepted and duplicate. Mark the job delivered.
- 400 invalid fields, 401 key/signature/time, 403 scope or workspace unavailable, 409 conflicting ID, 413 too large, 415 wrong content type. Correct the cause before retrying.
- 429 means an IP limit (120/minute per instance), connection limit (30 new events per rolling minute), or workspace plan limit. Respect Retry-After and pause if the plan is exhausted.
- For network failures or 5xx use capped exponential backoff with jitter, then alert an operator. Keep the original ID.

## Maintenance

Rotate before 90 days. Generate a fresh pair, pause the delivery worker, replace the public key via Rotate key, update the server secret and resume. The ID stays the same. Revoke a compromised connection immediately. Revocation stops future imports and preserves existing records. Reconnecting uses a new ID and separate deduplication history.
