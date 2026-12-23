# Drape

[Live site](https://drape-jade.vercel.app) · [Try the demo](https://drape-jade.vercel.app/demo)

Drape is a personal wardrobe app. Photograph clothes, organize them by category and color, and combine pieces into saved outfits.

## Explore the app

| Route | What you can do |
| --- | --- |
| `/demo` | Try a sample wardrobe with no account. Changes stay in the current tab. |
| `/wardrobe` | Manage pieces, favorites, outfits, inspiration and your display name. |
| `/guide` | Learn the upload and outfit workflows. |
| `/pricing` | View credit balances and available purchases. |
| `/admin` | Check service configuration as the designated administrator. |

## Run locally

Use Node.js 22.13 or later and npm.

```sh
git clone https://github.com/ved0104/Drape.git
cd Drape
npm ci
npm run dev
```

Open [the demo](http://localhost:3000/demo). No external services are required for the demo.

## Configure private wardrobes

Copy `.env.example` to `.env` if it does not already exist. Keep credentials in server environment variables and out of version control.

1. **MongoDB** — Create a database user with read and write access to the application database. Set `MONGODB_URI` to its connection string, percent-encoding special characters in the password. Set `MONGODB_DB` to the database name. Allow connections from your development and deployment environments.
2. **Session** — Set `NEXTAUTH_URL` to the site origin, initially `http://localhost:3000`. Generate a separate `NEXTAUTH_SECRET` for each environment with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. **Google** — Create a web OAuth client. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Register `http://localhost:3000/api/auth/callback/google` and the equivalent URL on your deployment domain. Add test users if the consent screen is in testing.
4. **Administrator** — Optionally set `ADMIN_EMAIL` to the verified Google address that should have administrator access. This account can run edits without a credit limit.

Restart the server after editing the environment. Sign in at `/login`. The first login creates a wardrobe automatically. Select your initials in the header to change your display name.

## Optional integrations

- **Garment editing and tagging** use the server API key and image and text model settings listed in `.env.example`. Configure provider spending limits before enabling edits. Manual uploads work independently.
- **Checkout** stays disabled by default. Confirm pricing in `app/plan.ts`, configure Razorpay credentials and test payment capture before enabling `CHECKOUT_ENABLED`.
- **Inspiration imports** use optional Instagram and Pinterest tokens for the administrator.

## Deploy on Vercel

1. Import the GitHub repository into Vercel using the Next.js preset and repository root.
2. Add the required project environment variables. Use the production HTTPS origin for `NEXTAUTH_URL` and register that exact Google callback URL.
3. Deploy the main branch. Redeploy after changing environment variables.
4. Visit `/demo`, save an outfit and reload. Then sign in, rename your profile, upload a piece and confirm both persist after signing out and back in.

## Development checks

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check application code |
| `npm run build` | Compile and type-check a production build |
| `npm test` | Check the running server at localhost:3000 or the origin supplied via `TEST_URL` |
| `npm start` | Serve the production build locally |

The Next.js App Router serves the interface and API. MongoDB stores account balances and orders in `accounts`, and user-owned photos, wardrobe entries and preferences in `records`. The API checks the signed-in account when reading or changing private data.
