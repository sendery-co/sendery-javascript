# Sendery for JavaScript and TypeScript

Send published Sendery templates from JavaScript and TypeScript.

[Documentation](https://sendery.co/en/docs/javascript) · [API reference](https://sendery.co/en/docs/send-email) · [Changelog](CHANGELOG.md)

## Requirements

Node.js 22.12+. The package uses ES module imports and includes TypeScript types.

## Install

```bash
npm install @sendery/sdk
```

## Set up

Choose a published template and create a [project API key](https://sendery.co/en/docs/authentication). Store the key as `SENDERY_API_KEY` on your server.

```bash
export SENDERY_API_KEY="your_project_api_key"
```

## Development and staging

Use a **Sandbox** API key for development and staging. Sendery prevents email and workflow delivery from that key, even when the project is live. Production requires a **Live** key and live sending enabled on the project. Keep keys on the server. Test event-definition changes in a separate sandbox project.

To get a published template’s content without sending or saving an email:

```ts
const content = await sendery.render({ template: 'welcome', data: { name: 'Steven' } });
// content.subject, content.html, content.text
```

Rendering is limited to 10 requests per minute per workspace and 100 / 1,000 / 5,000 / 10,000 per calendar month on Free / Starter / Business / Scale or Enterprise. Render errors stop delivery.

## Send an email

Replace `your-template` with your published template’s key and `data` with its variables.

The response contains the accepted email’s `id` and `status`.

```javascript
import { Sendery } from '@sendery/sdk';

const apiKey = process.env.SENDERY_API_KEY;
if (!apiKey) throw new Error('Set SENDERY_API_KEY on your server.');

const sendery = new Sendery(apiKey);
const receipt = await sendery.send({
  to: 'steven@example.com',
  template: 'your-template',
  data: { name: 'Steven', action_url: 'https://example.com/start' },
});

console.log(receipt.id);
```

## Send a specific version

Choose a [published template version](https://sendery.co/en/docs/send-email#section-5) to keep sending it after newer versions are published. By default, Sendery uses the latest version.

```javascript
const receipt = await sendery.prepare({
    to: 'steven@example.com',
    template: 'your-template',
    data: { name: 'Steven', action_url: 'https://example.com/start' },
}).version(3).send();
```

## Attachments

Use `attachment()` to create an attachment from file bytes. The helper handles base64 encoding.

Send up to 10 files totaling 5 MB. See the [attachment reference](https://sendery.co/en/docs/send-email#section-6) for supported formats and limits.

```javascript
import { Sendery, attachment } from '@sendery/sdk';
import { readFile } from 'node:fs/promises';

const apiKey = process.env.SENDERY_API_KEY;
if (!apiKey) throw new Error('Set SENDERY_API_KEY on your server.');

const sendery = new Sendery(apiKey);
const file = await readFile('/path/document.pdf');

await sendery.prepare({
    to: 'steven@example.com',
    template: 'your-template',
    data: { name: 'Steven', action_url: 'https://example.com/start' },
    attachments: [attachment('document.pdf', file, 'application/pdf')],
}, 'your-idempotency-key').retry().send();
```

In Next.js and Nuxt, use this in server-side routes or actions.

## Retrieve an email

Use the returned ID to [check delivery status](https://sendery.co/en/docs/get-email).

```javascript
const message = await sendery.get(receipt.id);
console.log(message.status);
```

## Retry a send

Use `retry(3)` for up to three extra attempts after temporary failures. Keep the same [idempotency key and email data](https://sendery.co/en/docs/idempotency) on every attempt.

```javascript
const email = sendery.prepare({
  to: 'steven@example.com',
  template: 'your-template',
  data: { name: 'Steven', action_url: 'https://example.com/start' },
}, 'your-idempotency-key');

const receipt = await email.retry(3).send();
```

## Handle errors

Catch the SDK exception to inspect the [status and code](https://sendery.co/en/docs/errors). Retry delays are in seconds. The example uses the prepared `email` from the [retry example above](#retry-a-send).

```javascript
import { SenderyError } from '@sendery/sdk';

try {
  const receipt = await email.retry(3).send();
  console.log(receipt.id);
} catch (error) {
  if (error instanceof SenderyError) {
    console.error(error.status, error.code, error.errors);
    // error.retryAfter is a delay in seconds, when provided.
  }
  throw error;
}
```

## Frameworks

Follow the server setup for [Next.js](https://sendery.co/en/docs/next) or [Nuxt](https://sendery.co/en/docs/nuxt).

## More

Learn how to [retry emails without duplicate sends](https://sendery.co/en/docs/idempotency).

## License

[MIT](LICENSE).

## Events and workflows

Send events such as account signups or orders from your app. Your team can use them to automate emails in Sendery, choosing the content, recipients, and timing. Available on all plans.

Start with [Register event definitions](https://sendery.co/en/docs/register-event-definitions) to define the data Sendery can expect, then [send events](https://sendery.co/en/docs/send-events) as they happen. Define at least one email address field and include an address when sending events.

```typescript
const receipt = await sendery.event({
  name: "account.created", language: "en",
  object: { type: "account", id: "842" },
  data: { email: "steven@example.com", name: "Steven" },
}).retry().send();
```

`language` selects a published template translation; omit it to use the template’s default.

Retries reuse the same event data and idempotency key. To retry across jobs or process restarts, supply and persist your own key. A successful response confirms that Sendery accepted the event. [Learn what you can automate with workflows](https://sendery.co/en/docs/build-workflow).

## Verify webhooks

Call `await verifyWebhook(secret, rawBody, headers)` with the signing secret, the original body as a string or Uint8Array and the request headers as a Headers object. Check the result before parsing JSON. The helper rejects signatures more than five minutes from the current time. Ignore duplicate [webhook IDs](https://sendery.co/en/docs/webhooks).
