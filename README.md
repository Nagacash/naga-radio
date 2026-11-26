<div align="center">

<img src="public/assets/aistudio/naga-logo_5bd12d3d.png" alt="Naga Radio Hub logo" width="180" />

# Naga Radio Hub

**Curated online radio and DJ mix discovery, playing sets from Mixcloud and SoundCloud.**

![React](https://img.shields.io/badge/React-19-2E6BFF)
![TypeScript](https://img.shields.io/badge/TypeScript-7-2E6BFF)
![Vite](https://img.shields.io/badge/Vite-8-9333EA)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-22C58B)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%2B_Firestore-F4C430)

</div>

---

## Features

- **Two sources, one player:** a persistent player for Mixcloud and SoundCloud embeds, with a listening queue.
- **Radio-style playback:** the newest approved mix is featured and playback moves on to the next set. The site tries to autoplay; where the browser blocks sound, one tap on **Tune In** starts it.
- **Mix submissions:** DJs sign in with Google and send in a mix. Mixcloud links auto-fill the title, artwork, duration and tags. SoundCloud links auto-fill the title, artist and artwork.
- **Curator desk:** admins approve or decline pending mixes and can remove published ones.
- **Email alerts:** each new submission can notify the curator through [Resend](https://resend.com).
- **Firestore security rules:** deny by default, validated writes, and submissions readable only by their sender and curators.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Lucide |
| Data and auth | Firebase Authentication (Google), Cloud Firestore |
| Server | Express (serves the app and sends email alerts) |

## Getting started

**Requirements:** Node.js 22 or later, [pnpm](https://pnpm.io), and a Firebase project.

```bash
pnpm install
```

```bash
cp .env.example .env
```

```bash
pnpm dev
```

Then open <http://localhost:3000>.

## Environment variables

Set these in `.env` locally, or in your host's settings. Never commit `.env`.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key. Without it, submissions are saved but no email is sent. |
| `SUBMISSION_NOTIFY_EMAIL` | Address that receives new submission alerts. |
| `RESEND_FROM_EMAIL` | Sender address. The default `onboarding@resend.dev` only delivers to your own Resend account email; verify a domain to send elsewhere. |
| `APP_URL` | Public address of the app, used for the link in alert emails. |
| `PORT` | Server port. Defaults to `3000`. |

## Firebase setup

1. In **Authentication**, enable the **Google** sign-in provider.
2. Under **Authentication → Settings → Authorized domains**, add your live domain.
3. Create a **Cloud Firestore** database.
4. Put your web app settings, including `firestoreDatabaseId`, in `firebase-applet-config.json`.
5. Publish [`firestore.rules`](firestore.rules) to that database. Pushing to GitHub does not publish them.

The Firebase web config is meant to be visible in the browser. Access is controlled by the security rules, so keep them published and restrict the API key in Google Cloud.

### Curator accounts

To change who can approve mixes, update both of these:

- `BOOTSTRAPPED_ADMIN_EMAILS` in [`src/firebase.ts`](src/firebase.ts)
- `isBootstrappedAdmin()` in [`firestore.rules`](firestore.rules), then publish the rules again

The sign-in messages in [`src/components/SubmitModal.tsx`](src/components/SubmitModal.tsx) also name the curator addresses.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Build for production into `dist/` |
| `pnpm start` | Serve the production build (run `pnpm build` first) |
| `pnpm lint` | Type-check the project |
| `pnpm test` | Test the sign-in token checks |
| `pnpm preview` | Preview the static build, without the email endpoint |

## Deployment

### Netlify

[`netlify.toml`](netlify.toml) sets the build command, publish folder and page routing. The email endpoint runs as a [Netlify Function](netlify/functions/notify-submission.ts).

1. In Netlify, import this repository.
2. Under **Site configuration → Environment variables**, add `RESEND_API_KEY` (mark it as secret), `SUBMISSION_NOTIFY_EMAIL`, `RESEND_FROM_EMAIL` and `APP_URL`. Enter values without quotation marks.
3. Deploy. Redeploy after changing a variable.
4. Add your Netlify domain, without `https://`, to Firebase under **Authentication → Settings → Authorized domains**.

### Other Node.js hosts

Set the environment variables, run `pnpm build`, then `pnpm start`. Static-only hosting such as GitHub Pages cannot run the email endpoint.

> **Before launch:** add rate limiting to `POST /api/notify-submission`. It requires a signed-in user but does not currently limit how often they can call it.

## Project structure

```text
├── server.ts          # Express server (local and Node hosts)
├── shared/            # Email notification logic
├── netlify/functions/ # Email endpoint on Netlify
├── firestore.rules    # Database security rules
├── security_spec.md   # Security invariants and attack cases
└── src/
    ├── App.tsx        # App state, Firestore listeners, curator actions
    ├── firebase.ts    # Firebase setup and admin list
    ├── components/    # Pages, player, submit and approval modal
    ├── data/          # Curated mix catalogue
    └── utils/         # Mixcloud and SoundCloud widget helpers
```

## Music and embeds

Audio is played through the official Mixcloud and SoundCloud widgets. This repository hosts no audio files, and rights to each mix remain with their owners.
