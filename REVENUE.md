# AuraOS AI Revenue Desk

Use the existing npm run dev or npm run build scripts. Run node --test test/revenue.test.mjs. No new dependencies. Vite proxies /api/desk to BACKEND_URL, default http://localhost:4000. Set VITE_API_BASE_URL on a same-site production host and retain the SPA fallback. See the backend REVENUE.md for migration and role setup.

* / and /demo/overview show a clearly marked fictional salon. Use the workspace selector to register or sign in. Sample data uses this browser only. Never enter real contacts in the demo. Reset sample in Settings.
* /desk opens the authenticated workflow. Register, set the workspace time zone and services, then add staff using their existing account emails. Use Settings for the public form link, exports and catalogue. Enter one service per line as name | price or range. Money uses two decimal places in the supported currencies.
* In Enquiries, select New enquiry or Import CSV. The header is name,phone,email,service,source,message,value. Enter at least one contact method. Use the displayed source names, quoted CSV for commas, maximum 100 records per import.
* Open an enquiry to assign staff, schedule follow-ups, review drafts and record appointments. Select the customer name for shared contact details and activity history. In Follow-ups, open a task to complete or reschedule it. Appointments record outcomes only. No messages are sent and no calendar capacity is reserved.
* Overview and Reports use the workspace date. Booking value sums confirmed and completed visits by appointment date. Conversion divides distinct enquiries in the selected creation cohort with at least one confirmed or completed visit by all enquiries in that cohort. Current follow-up alerts ignore the reporting range. Overdue means an earlier local day. An open estimate excludes booked, completed and lost enquiries. No cash collection is inferred.
* /pricing uses published database versions. /admin requires a separately authorised platform identity. /brand, /build, /brain and /app retain the previous Brand Brain experience. Its existing provider configuration is separate.

Before launch, check hosting fallback routes, service connectivity, data retention, authentication and isolation in a non-production environment. Demo responses are templates. Live model access requires explicit backend configuration.
