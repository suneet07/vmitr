# Vmitr website and member area

The full Vmitr website and the private member area (`/dashboard`), built with React on Next.js 16. The backend is an Express app in `backend/`. Animations use GSAP and Lenis.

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

The website runs without any settings. The member area needs the backend and a database: see [Try it on your computer](#try-it-on-your-computer). Until one is connected, `/login` points members to the existing system.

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
- `components/app/`: the parts of the member area
- `lib/app/api.js`: the only way the website gets or changes data: it calls the backend
- `backend/`: everything behind the screens, see [The backend](#the-backend)
- `shared/`: wording and formats that the website and the backend both use, such as dates, rupees and the names of jobs
- `compose.yaml`, both `Dockerfile`s and `docker/`: only for trying it on your own computer
- `components/`: the parts the pages are made of
- `data/`: the text for services, chapters (`plans.jsx`), team and member quotes. Most wording changes happen here.
- `lib/site.js`: phone number, WhatsApp number, email, address, map pin, member login link and the agency link in the footer
- `lib/motion.js`: page animations and smooth scrolling. With "reduce motion" on, the pages are static.
- `lib/light.js`: the moving green light (WebGL). `public/img/light*.jpg` are its still versions.
- `public/img/`: photos and logo

## Member area

Members pass referrals, record business and one-to-ones, invite visitors, book events, take courses and write to each other. Chapter leaders run the weekly meeting and look after goals, speakers, applications and new members. Vmitr admins manage regions, chapters, members, fees, payments, events, training and emails.

Who can do what:

| Role | What it opens |
| --- | --- |
| Vmitr admin | Everything |
| Regional manager | All chapters of their region: every job in them, approving applications, giving out jobs, payment totals and health scores |
| Chapter adviser | The chapters they were given, to look at only, without money and applications |
| Chapter head | Everything in their own chapter, except approving applications and giving out jobs |
| Meeting lead, Visitor host, Membership lead, Growth lead, Page editor | Their own part of the chapter |
| Treasurer | Their own chapter's payments, renewals and money book |
| Education coordinator | Learning topics, courses and learning hours of their own chapter |
| Member | Their own entries, profile, membership and the member pages |

An admin gives these roles on the member's form. `shared/roles.js` holds the rules.

### Try it on your computer

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/), nothing else. Start it, then:

1. Get the code: on GitHub choose the branch, then Code, Download ZIP, and unzip it.
2. Open the unzipped folder (the one with `compose.yaml` in it), right-click an empty spot and choose "Open in Terminal".
3. Run:

```
docker compose up --build
```

The first start takes several minutes. When the website says "Ready", open http://localhost:3000/sign-in. The password for everyone is `vmitr-test-2026`:

| Sign in as | To see it as |
| --- | --- |
| admin@example.com | Vmitr admin |
| ravi@example.com | Regional manager |
| tara@example.com | Chapter adviser |
| asha@example.com | Chapter head |
| bharat@example.com | Meeting lead |
| charu@example.com | Visitor host |
| esha@example.com | Membership lead |
| farhan@example.com | Growth lead |
| gita@example.com | Page editor |
| hari@example.com | Treasurer |
| jatin@example.com | Education coordinator |
| dev@example.com | Member |
| kabir@example.com | Head of the other chapter |

Without signing in, try `/chapters/arambh`, `/visit/arambh` and `/apply/arambh`.

Press Ctrl+C to stop. Your changes are still there next time. `docker compose down -v` deletes them, so the next start is fresh.

**What is made up or simulated here:** every person, meeting detail and price. The two chapters and what they offer come from vmitr.com. A line on top of every page says that it is a test copy (`TEST_COPY`). Payments use a "Pretend to pay" button. Emails are written to Admin, More, Email log and go nowhere; the same page has a button for the daily reminders. The helper gives suggestions but answers no questions, unless you set `ANTHROPIC_API_KEY`.

Everything stays on your computer. Do not put real members in it: the passwords in `compose.yaml` are examples.

### Connect the live site

The website and the backend are two apps, so they are hosted as two projects from this one repository. The live site (Vercel projects `vmitr` and `vmitr-backend`, Supabase project `vmitr`) and the test copy at https://vmitr-demo.vercel.app (`vmitr-test` and `vmitr-test-backend`, Supabase project `vmitr-test`) both run this way. They share nothing. To repeat it elsewhere:

1. Create a Supabase project in the Mumbai region, and in it a database user that may only create and use tables in the schema `public`. Use that user in `POSTGRES_URL`, not `postgres`.
2. Host the backend: any host that runs Node.js 22 works, and so does a second Vercel project with `backend` as its Root Directory. Keep "Include source files outside of the Root Directory" on, because the backend uses `shared/`. Give it the settings in `backend/.env.example`, with long random codes for `SETUP_CODE` and `CRON_SECRET`. `backend/vercel.json` tells Vercel that it is an Express app and runs it in Mumbai, near the database. Set the build command to `node scripts/migrate.mjs`, which creates the tables on the live site; elsewhere run it with `--now`.
3. In the website's project, add the settings in `.env.example`, with the backend's address as `API_URL`, and deploy again.
4. Open `/setup`, enter the code and create the first admin. The page then closes for good, and `SETUP_CODE` can be removed.
5. In Admin, add the chapters and members. Under More, Fees and GST, set the prices and the details for invoices. Without a price, an approved applicant joins without paying.

Switch these on when you have the accounts (names in `backend/.env.example`):

- **Emails**, with Resend. Without it, admins send links by WhatsApp and every email is only written to the log.
- **Online payments**, with Razorpay. Without it, admins record payments by hand. Try it with Razorpay's own test keys first.
- **Questions to the helper**, with a Claude API key. It sends the member's question, type of business and own totals to Anthropic, which keeps them for 30 days. Say so in the privacy notice before you turn it on.

### Vmitr as an app

The website and the member area install as one app. In Chrome or Edge, open the menu and choose Install app; members also have "Install the app" in their account menu. On an iPhone, tap Share, then Add to Home Screen. The app opens the dashboard for someone who has signed in on that device, and the website for everyone else.

To try it on an Android phone before the site is live: start Vmitr on your computer as above, turn on USB debugging on the phone, and connect it by cable. In Chrome on the computer open `chrome://inspect/#devices`, choose Port forwarding, add port `3000` for `localhost:3000` and enable it. Then open `http://localhost:3000` in Chrome on the phone and install it. It works while the cable is connected. Phones only install from a secure address, so the computer's network address does not work.

Without internet, the website's pages still open. Member, chapter and admin pages and photos are never kept on the device by the app, because devices are shared; they show "You have no internet" instead. `public/sw.js` decides this: never add a private page to its list, and raise its number after a change. The icons are in `public/app`.

### Work on the code

You need Node.js 22 and a test Supabase project. Fill in the settings of both apps, then start each in its own terminal:

```
cd backend
cp .env.example .env          # fill it in
npm ci
npm run migrate               # creates the tables
npm run seed                  # adds the made-up members
npm run dev                   # http://localhost:4000

cp .env.example .env.local    # in the main folder; fill it in
npm ci
npm run dev                   # http://localhost:3000
```

Never point the seed at the live database; it refuses to run where members already exist.

To change the database, add a new numbered file to `backend/db/migrations`; never edit one that has already run.

### The backend

Every feature has its own folder in `backend/src/modules`, with the same files in each. For goals:

| File | What it does |
| --- | --- |
| `goals.routes.js` | The addresses, and who may use them |
| `goals.validation.js` | Checks and tidies what was sent |
| `goals.controller.js` | Reads the request, calls the service, sends the answer |
| `goals.service.js` | The rules of the feature |
| `goals.model.js` | The database queries, and nothing else |

A request goes through them in that order. Small features leave out files they do not need. Around them:

- `src/server.js` starts the app, `src/app.js` puts it together, and `src/routes.js` lists all features with their addresses
- `src/config/`: settings, the database and Supabase
- `src/middleware/`: who is signed in, what they may do, checking input, and turning errors into answers
- `src/utils/`: small helpers for dates, checks and Excel files
- `db/migrations/`: the database, as numbered SQL files
- `test/`: the tests

To add a feature, copy the folder of a similar one and add it to `src/routes.js`.

### Tests

The backend's tests cover signing in, roles, payments, meetings, privacy, looking after chapters and the admin's work. They use an empty database of their own, and never send an email or take money:

```
docker compose run --rm --build tests
```

A second check opens every page of the running website as an admin, a regional manager, an adviser, a chapter head and a member. Start Vmitr with Docker, then in the main folder:

```
npm ci
npm test
```

To check an online test copy instead, set `TEST_SITE_URL`, `API_URL`, `NEXT_PUBLIC_SUPABASE_URL` and `TEST_PASSWORD`.

### Rules worth knowing

The files named here are in `backend/`.

- The backend checks the person's role on every request (`src/middleware/auth.js`). The website only hides what a person cannot use.
- The amount of a business entry is visible only to the member who entered it. Group totals show only once three members have entered business (`src/modules/stats`).
- Submitting a weekly meeting closes the chapter's entries up to that date. The chapter head can unlock the latest one.
- After five wrong passwords an email address has to wait 15 minutes (`src/modules/auth`).
- Everyone can change their password under My profile. It asks for the current one, and signs out their other devices.
- A price for a chapter comes before the price of its region, and that before the general one (`src/modules/fees`).
- A chapter can answer each renewal first. An admin decides under Rules whether that answer is needed (`src/modules/renewals`).
- The health score of a chapter and its advice are in `src/modules/oversight/health.js`.
- Library files are kept in the database, up to 2.5 MB each, and always open as downloads.
- One member per category in a chapter; an admin can allow an exception per member.
- The participation score, the parts of a meeting and the words of every automatic email are set by an admin, not in the code.
- GST is added only once both a GSTIN and a rate are entered. An invoice keeps the details it was made with. An accountant should check the first ones.
- A payment counts only after Razorpay confirms it to the server (`src/modules/payments`), never on the browser's word alone.
- Each automatic email has a key, so running the daily reminders twice sends nothing twice (`src/modules/reminders`).
- A member's contact card and name on the public chapter page appear only after they switch the card on.
- To answer a data deletion request, remove the member, then use "Erase personal details". If details ever leak, tell the people affected and the Data Protection Board of India. A lawyer should check the privacy notice (`app/(members)/privacy`) before launch.

## Good to know

- **Services section:** there are two versions. `components/ServiceCards.jsx` is in use. `components/Services.jsx` is the earlier one, kept so it can be swapped back; a note in `app/(site)/page.jsx` says how.
- **Forms:** they open WhatsApp or the visitor's email app with the message filled in. The site stores nothing.
- **Photos:** `next/image` makes the smaller sizes. If you replace a photo with one of a different size, update `data/photos.js`.
- **Map:** `components/StreetMap.jsx` (colours in `lib/mapStyle.js`) uses MapLibre and the site's own tiles in `public/map`, so it needs no account or key. The tiles cover north-west Delhi and were made from Overture Maps / OpenStreetMap data (ODbL), so the credit on the map must stay. To move the pin, change `office` in `lib/site.js`. `public/img/map.webp` is the still version for browsers without WebGL.
- **Fonts:** Geist and Newsreader, both under the Open Font License. The licences are in `app/fonts`.
