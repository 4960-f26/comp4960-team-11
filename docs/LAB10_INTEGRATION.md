# Lab 10: Discord Referral Notifications

## Integration specification

- **One job:** use the team bot to notify the coordinator Discord channel when the real referral-intake CUJ saves a referral.
- **Request contract:** call Discord's Create Message endpoint with exactly the synthetic patient name and request workflow status. Do not send the patient ID, referral ID, provider, reason, urgency, supporting details, or timestamps. The bot token and target channel come from `DISCORD_BOT_TOKEN` and `DISCORD_CHANNEL_ID`; the token is never included in source, logs, or the browser response.
- **Expected response:** Discord must return HTTP `200` with a message JSON object containing a non-empty string `id` and the configured string `channel_id`. The adapter checks the target instead of depending on returned message content, which Discord may omit when the Message Content privileged intent is disabled.
- **Fallback:** use a three-second timeout and retry once. If configuration is missing, the service fails, or the response is malformed, keep the referral and return a clear instruction to notify coordinators manually. Log one diagnostic line containing only a reason code and attempt count.

Only synthetic class data may be entered in this application. The bot is given
only `View Channel` and `Send Messages` access to a team-controlled channel.
Discord mentions are disabled.

## Adapter boundary

`DiscordReferralNotifier.notify(referral)` is the only
vendor-facing method used by the referral route. It translates the application's
`Referral` model into Discord's authenticated Create Message request and
translates the checked response into the app-owned `sent` or `fallback` outcome.
The route and UI do not depend on a Discord response shape.

## Verification table

| Case | Fake service behavior | Expected result | Automated evidence |
|---|---|---|---|
| Normal submission | HTTP 200, matching channel ID, string message ID | Message contains only patient name and request status; outcome is `sent` | `test_discord_adapter_sends_only_patient_name_and_request_status` |
| Malformed response | HTTP 200 with wrong field types | Retry once, then return fallback | `test_discord_adapter_retries_malformed_response_then_falls_back` |
| Discord API unavailable | HTTP 503 twice | Referral still returns 201, UI receives manual fallback, and a safe warning is logged | `test_discord_api_outage_keeps_referral_submission_working` |
| Missing configuration | No bot token or channel ID | Referral remains saved and fallback is returned without exposing a secret | Covered by the route's default adapter behavior; manual demo case |
| Mention-like patient name | A synthetic name contains Discord mention syntax | Message is sent with mention parsing disabled | Asserted in the normal adapter test payload |

## Forced-failure demo

1. Start the app with `DISCORD_BOT_TOKEN` empty or invalid.
2. Submit a synthetic referral through the normal intake screen.
3. Confirm the referral is saved and its ID is displayed.
4. Confirm the screen says the Discord notification could not be sent and instructs staff to notify coordinators manually.
5. Confirm the backend logs one failure line without the bot token, patient name, or request status.

For the real-result demo, restore a valid bot token and submit another synthetic
referral. Confirm the Discord message contains only `Patient: <synthetic name>`
and `Request status: Received`, and the UI says `Discord notified`.

If Discord itself is unavailable, the bot cannot post an outage message through
the unavailable Discord API. The application retries, shows the staff fallback,
and logs the issue. Detecting that the CommunityCare API process itself is down
requires an external uptime monitor, because code in a stopped process cannot
send a notification.
