# AuraOS public catalogue and booking guide

## Connect in minutes

1. In Revenue Desk, open **Services & catalogue** as a verified owner. Set prices and visibility. Turn on appointment requests if you want to offer times. Save the catalogue.
2. Publish your business page in **Settings**. In **Website integrations** select a layout and copy the code into an HTML block. Use one block per widget. A site with a restrictive content policy needs to allow scripts and frames from https://api.aura6media.com.
3. In WordPress you can instead download the plugin from Website integrations. Install the ZIP under Plugins → Add New → Upload Plugin, activate it and paste your generated shortcode into a Shortcode block.
4. Check the preview before sharing. It displays your published services without sending submissions. Requests made through an installed widget create real records and consume enquiry allowance. Cancel any test requests to release their time.

Example for the published slug `studio`

```html
<script src="https://api.aura6media.com/api/v1/public/widget.js" data-business="studio" data-mode="booking" defer></script>
```

Modes include booking, enquiry, catalogue and floating. Use the published slug, which may differ from your business name. Updating the catalogue changes the next load of every embed. To remove public access, unpublish your business page. The signed website connector is separate and can be revoked separately.

## For custom websites

Use `https://api.aura6media.com/api/v1/public/{slug}`. No secret or account cookie belongs in a public website. Only published businesses with an available workspace can take new requests. A catalogue is public and may be displayed by any site.

| Method | Path | Result |
| --- | --- | --- |
| GET | /business | Name, currency, timezone, scheduling, opted-in team |
| GET | /categories | Published category names |
| GET | /services | Public service IDs, descriptions, durations, categories, prices, business and version |
| GET | /availability?serviceId=ID&date=YYYY-MM-DD | Available UTC timestamps in slots, optionally filtered by staffId |
| POST | /enquiries | New enquiry |
| POST | /appointments | Appointment request |

```js
const base = 'https://api.aura6media.com/api/v1/public/studio'
const response = await fetch(base + '/services', {credentials: 'omit'})
if (!response.ok) throw Error('Services unavailable')
const {services, business, version} = await response.json()
for (const item of services) {
  const money = new Intl.NumberFormat(undefined, {
    style: 'currency', currency: business.currency
  }).format(item.amount / 100)
  const price = item.pricing === 'Quote' ? 'On enquiry' :
    (item.pricing === 'From' ? 'From ' : '') + money
  console.log(item.category, item.name, price)
}
```

Treat service fields as text. Prices are integer minor units. For INR, 50000 means ₹500. Fixed prices are recorded on new requests. Starting prices and quotes need business confirmation. No price, payment status, internal customer IDs or workspace IDs are accepted from public forms.

Send JSON with name, email or phone, serviceId, version, consent explicitly set to true after obtaining permission, and a unique UUID ref. An optional message may contain up to 1,500 characters. For appointments include an at timestamp exactly as returned by availability. If a specific person is requested, include the same public staffId on the availability query and the appointment submission.

```js
// Run only after your customer submits the form. Retain this body for retries.
const body = {name, email, serviceId, version, ref: crypto.randomUUID(), consent, at}
const result = await fetch(base + '/appointments', {
  method: 'POST', credentials: 'omit',
  headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)
})
```

201 means received. 200 acknowledges a duplicate. Both leave the appointment pending business confirmation. Retry network errors with the same ref and body. A changed catalogue, conflicting reference or unavailable time can return 409. Refresh times and prices before asking the customer to confirm a change. Handle 400 invalid input, 403 disabled scheduling, 404 unavailable pages and 429 rate or plan limits. The current public routes allow up to 120 requests per minute and 12 submissions per ten minutes per IP per server instance.

Scheduling uses 15-minute start intervals from opening time, the next 60 days and the workspace time zone. Requested and confirmed visits reserve their duration until changed. Unassigned visits block the shared calendar. When staff calendars are enabled, only selected available members participate.

## Registered partner apps

The public widget needs no OAuth setup. For partner attribution and webhooks, ask the platform operator to register a client ID, fixed HTTPS redirect URI and optional webhook with a separate shared signing secret.

1. Generate a fresh state and PKCE verifier using a standard OAuth client. Use 32 random bytes encoded base64url for each. Retain them server-side for this transaction.
2. Open `https://auraos.aura6media.com/desk/integrations` with URL-encoded query parameters client_id, redirect_uri, response_type=code, scope=`catalogue:read requests:write`, state, code_challenge_method=S256 and code_challenge. The verified owner selects the correct workspace and approves. Handle denial and verify the returned state before exchanging the code.
3. Within 120 seconds, POST form-encoded grant_type=authorization_code, client_id, redirect_uri, code and code_verifier to `https://api.aura6media.com/oauth/token`. Store the resulting access_token only on your server. Send it as an Authorization Bearer header on server requests for the returned slug. Reconnect after 24 hours. This replaces the previous grant. The owner can revoke access from Website integrations.
4. The optional webhook sends catalogue.updated, enquiry.created, appointment.requested and payment.received events for public catalogue changes, public requests and reconciled payments during an active grant. Notifications include a unique id, type and slug. They omit customer contact details. Validate the AuraOS-Timestamp Unix seconds header within five minutes. Compute HMAC-SHA256 over the timestamp, a dot, and the exact raw body with your shared secret. Compare the hex digest with AuraOS-Signature using a constant-time library function. Deduplicate by id and respond with a 2xx after durable acceptance. Up to six attempts are made while access remains active.
