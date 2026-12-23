# Drape

[Live site](https://drape-jade.vercel.app) · [Try the demo](https://drape-jade.vercel.app/demo)

Drape is a personal wardrobe app. Photograph clothes, organize them by category and color, and combine pieces into saved outfits.

## Explore the app

| Route | What you can do |
| --- | --- |
| `/demo` | Try a sample wardrobe with no account. Changes stay in the current tab. |
| `/wardrobe` | Manage pieces, favorites, outfits, inspiration and your display name. |
| `/guide` | Learn the upload and outfit workflows. |
| `/pricing` | Check optional image editing costs. |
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
4. **Administrator** — Optionally set `ADMIN_EMAIL` to the verified Google address that should have administrator access.

Restart the server after editing the environment. Sign in at `/login`. The first login creates a wardrobe automatically. Select your initials in the header to change your display name.

## Optional integrations

- **Stable Horde** handles garment edits. Set a registered `HORDE_API_KEY` on the server. Anonymous keys are disabled. Photos go to community workers, with trusted workers requested and dataset sharing disabled. Drape checks the queue for up to ten minutes. You can cancel a pending edit.
- **Google AI Studio** powers descriptions and style analysis. Set `GEMINI_API_KEY` on the server and optionally override `GEMINI_TEXT_MODEL`. This is independent of photo editing.
- **Photo editing** runs when you select Edit. You can restore the original before saving. Drape limits requests to 10 photo edits and 30 automatic descriptions per account per hour. Manual saves work independently.
- **Descriptions** combine a photo caption with your entered details when you save a piece.
- **Inspiration imports** use optional Instagram and Pinterest tokens for the administrator.

## Share a wardrobe

Visit `/sharing` and grant access to a verified Google email. Send the copied link privately or have the recipient open **Shared with me**. Drape does not send email. Revocation stops new page and image requests. Names, photos, generated descriptions and saved outfits are visible to viewers. Original notes, references and account data remain private.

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

The Next.js App Router serves the interface and API. MongoDB stores description usage in `accounts`, viewing grants in `invitations`, and user-owned photos, wardrobe entries and preferences in `records`. The API checks the signed-in account when reading or changing private data.
