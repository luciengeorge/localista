# Welcome to Localista

## About Remix

📖 See the [Remix docs](https://remix.run/docs) and the
[Remix Vite docs](https://remix.run/docs/en/main/future/vite) for details on
supported features.

## Development

### Clone the repository

```bash
gh repo clone localista/localista
```

### Create a `.env` file

```bash
touch .env
```

The `.env` file should contain the following environment variables:

```plaintext
DATABASE_URL=''
SESSION_SECRET=''
TOAST_SECRET=''
CSRF_SECRET=''
CRM_SECRET=''
VERIFY_SECRET=''
CONTACTS_SECRET=''
HONEYPOT_SECRET=''
RESEND_API_KEY=''
SALESFORCE_CLIENT_ID=''
SALESFORCE_CLIENT_SECRET=''
TRIGGER_SECRET_KEY=''
TRIGGER_API_URL=''
TRIGGER_PROJECT_ID=''
CLOUDFLARE_API_TOKEN=''
CLOUDFLARE_ACCOUNT_ID=''
GOOGLE_MAPS_API_KEY=''
ANTHROPIC_API_KEY=''
NAVBAR_SECRET=''
INSTAGRAM_APP_ID=''
INSTAGRAM_APP_SECRET=''
INSTAGRAM_CALLBACK_VERIFICATION_TOKEN=''
GOOGLE_CLIENT_ID=''
GOOGLE_CLIENT_SECRET=''
EMAIL_ENGINE_TOKEN=''
EMAIL_ENGINE_WEBHOOK_SECRET='157'
SENTRY_DSN='/4507984952229968'
AWS_ACCESS_KEY=''
AWS_SECRET_ACCESS_KEY=''
PASSCREATOR_API_KEY=''
RSVP_SECRET=''
POSTHGOG_PROJECT_ID=''
TEMPLATE_SECRET=''
SENTRY_AUTH_TOKEN=''
APPSIGNAL_PUSH_API_KEY=''
APPSIGNAL_FRONTEND_KEY=''
```

### Create a `.npmrc` file

Ask a team member for the contents of the `.npmrc` file.

### Install dependencies

```bash
npm install
```

### Install Email Engine

Download Email Engine by following this
[link](https://emailengine.app/#downloads) Once installed, you can run the
following command to start the Email Engine server:

> [!WARNING]
> Make sure to launch the Email Engine server before running the Localista server.

```bash
npm run emailengine # or emailengine --dbs.redis="redis://127.0.0.1:6379/0"
```

If you are prompted to enter a username and a password, you should be able to
login with the following credentials:

```plaintext
username: admin
password: password
```

Otherwise you can follow the instructions on this
[link](https://emailengine.app/reset-password) to set up the credentials

Email Engine offers a 14 day free trial. If your trial expires in development
just flush your redis database to reset the trial.

```bash
redis-cli flushall
```

To receive webhooks from Email Engine, in the left navigation bar, click on
`Webhook Routing > Create new`:

- Give any name to the webhook
- You can leave the description blank
- the target URL should be `http://localhost:3001/webhooks/email`
- Check the box `Enable this Webhook Routing`
- In the filter function, copy/paste the following

```js
/*
// The following example passes webhooks for new emails that appear in the Inbox of the user "testaccount".
// NB! Gmail webhooks are always emitted from the "All Mail" folder, not the Inbox, so we need to check both the path and label values.

const isInbox = payload.path === 'INBOX' || payload.data?.labels?.includes('\\Inbox');
if (payload.event === 'messageNew' && payload.account === 'testaccount' && isInbox) {
    return true;
}
*/

const isInbox =
	payload.path === 'INBOX' || payload.data?.labels?.includes('\\Inbox')
if (
	(payload.event === 'messageNew' && isInbox) ||
	payload.event === 'messageUpdated' ||
	payload.event === 'trackOpen' ||
	payload.event === 'trackClick'
) {
	return true
}
```

- in the map function copy/paste the following

```js
// By default the output payload is returned unmodified.

return payload
```

Under `Configuration > Webhooks` make sure the following checkboxes are checked:

![webhook config](https://monosnap.com/image/B3UOcnUT4JkClTp2xJakaRox30k5bc)

Under `Configuration > OAuth2`, click on `Create new > Gmail`: Fill out the form
as you please and then ask a team mate for the configuration file for the OAuth2
credentials

### Start the server

```bash
npm run dev
```

### Explore the database

You can either use prisma studio for a better UX/UI

```bash
npx prisma studio
```

Or you can run this command in the terminal

```
npm run c
```

### Get latest code from `main`

To get the latest code, ideally you would `rebase` your branch from main instead
of `merging` main into your branch. This will keep your branch history clean and
easy to understand.

```bash
git status # clean status
git checkout main
git pull origin main
git checkout <your-branch>
git rebase main <your-branch>
```

In case of conflicts, you will need to resolve them manually. Once resolved, you
can continue the rebase process.

```bash
# resolve conflicts
git add .
git commit --no-edit
git rebase --continue
```

### Loging in

The seed file creates one `client` and one `user`. Look at the seed file to find
the credentials. Otherwise make sure to sign up and confirm your email. You will
receive the content of the confirmation email (along with the verification code)
in the server logs.

## Background jobs

Background jobs are run on [trigger.dev](https://trigger.dev/). Ask a team
member to give you access to the trigger workspace

## Deployment

The app is automatically deployed when a branch is merged to `main`. Make sure
to create a pull request and don't merge directly to main ⚠️
