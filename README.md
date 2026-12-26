# Vmitr website and member area

The full Vmitr website and the private member area (`/dashboard`), built with React on Next.js 16. Animations use GSAP and Lenis.

Live preview: https://vmitr.vercel.app

## Run it

You need Node.js 20.9 or newer.

```
npm ci
npm run dev      # preview at http://localhost:3000
```

To run the production version:

```
npm run build
npm start
```

The website runs without any settings. The member area needs a database: see [Member area](#member-area). Until one is connected, `/login` points members to the existing system.

## Publish it

**Vercel (in use now):** this repository is connected to Vercel, and every push to the `main` branch publishes itself to https://vmitr.vercel.app. To publish from another Vercel account, import the repository there as a new project; the default settings work.

**Any other host with Node.js:** run `npm ci`, `npm run build` and `npm start`. The site listens on port 3000; use `npm start -- -p 8080` for another port. It needs a running Node.js server, so uploading files to basic shared hosting is not enough.

### Before moving it to vmitr.com

The earlier member dashboard still runs on the current vmitr.com. This site links to it at `https://vmitr.com/login.html`, also from the new sign-in page. If this site takes over vmitr.com, those links would lead back to this site. First move the earlier system to its own address, such as `members.vmitr.com`, or stop using it, then change:

- `memberLogin` in `lib/site.js`
- `/dashboard.html` in `next.config.mjs`

Other old addresses, such as `/about.html`, already redirect to the new pages. The redirects are in `next.config.mjs`.

## Where things are

- `app/(site)/`: the public website, one folder per page, plus `globals.css` with the brand colours at the top
- `app/(members)/`: the member area, sign-in, visitor booking and privacy notice, plus `members.css` with the dashboard colours at the top
- `components/app/` and `lib/app/`: the parts and rules of the member area
- `db/migrations/`: the database, as numbered SQL files
- `components/`: the parts the pages are made of
- `data/`: the text for services, chapters (`plans.jsx`), team and member quotes. Most wording changes happen here.
- `lib/site.js`: phone number, WhatsApp number, email, address, map pin, member login link and the agency link in the footer
- `lib/motion.js`: page animations and smooth scrolling. With "reduce motion" on, the pages are static.
- `lib/light.js`: the moving green light (WebGL). `public/img/light*.jpg` are its still versions.
- `public/img/`: photos and logo

## Member area

Members pass referrals, record business and one-to-ones, and invite visitors. Chapter leaders run the weekly meeting. Vmitr admins manage chapters and members.

### Connect the database

1. In the Vercel project, open Storage and add **Supabase**, in the Mumbai region. Vercel fills in the database settings by itself.
2. In Settings, Environment Variables, add `SETUP_CODE` with a long random code of your choice, for Production.
3. Deploy again. The build creates the tables.
4. Open `/setup`, enter the code and create the first admin. The page then closes for good, and `SETUP_CODE` can be removed.

Emails are optional. With `RESEND_API_KEY` and `MAIL_FROM` set (see `.env.example`), invitations, password links, new referrals and visitor confirmations are emailed. Without them, admins send links by WhatsApp.

### Work on it locally

Copy `.env.example` to `.env.local`, fill it in from a test Supabase project, then run `npm run migrate` and `npm run seed`. The seed adds made-up people and prints how to sign in. It refuses to run on a database that already has members. Never point it at the live database.

To change the database, add a new numbered file to `db/migrations`; never edit one that has already run. The live build runs new files once. Previews never change the database.

### Rules worth knowing

- Every page and action checks the person's role on the server (`lib/app/auth.js`).
- The amount of a business entry is visible only to the member who entered it. Group totals show only once three members have entered business (`lib/app/stats.js`).
- Submitting a weekly meeting closes the chapter's entries up to that date. The chapter head can unlock the latest one.
- One member per category in a chapter; an admin can allow an exception per member.
- To answer a data deletion request, remove the member, then use "Erase personal details". If details ever leak, tell the people affected and the Data Protection Board of India. A lawyer should check the privacy notice (`app/(members)/privacy`) before launch.

## Good to know

- **Services section:** there are two versions. `components/ServiceCards.jsx` is in use. `components/Services.jsx` is the earlier one, kept so it can be swapped back; a note in `app/(site)/page.jsx` says how.
- **Forms:** they open WhatsApp or the visitor's email app with the message filled in. The site stores nothing.
- **Photos:** `next/image` makes the smaller sizes. If you replace a photo with one of a different size, update `data/photos.js`.
- **Map:** `components/StreetMap.jsx` (colours in `lib/mapStyle.js`) uses MapLibre and the site's own tiles in `public/map`, so it needs no account or key. The tiles cover north-west Delhi and were made from Overture Maps / OpenStreetMap data (ODbL), so the credit on the map must stay. To move the pin, change `office` in `lib/site.js`. `public/img/map.webp` is the still version for browsers without WebGL.
- **Fonts:** Geist and Newsreader, both under the Open Font License. The licences are in `app/fonts`.
