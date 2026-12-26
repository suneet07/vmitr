# Vmitr website

The full Vmitr website, built with React on Next.js 16. Animations use GSAP and Lenis.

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

There are no environment variables, passwords or keys to set up.

## Publish it

**Vercel (in use now):** this repository is connected to Vercel, and every push to the `main` branch publishes itself to https://vmitr.vercel.app. To publish from another Vercel account, import the repository there as a new project; the default settings work.

**Any other host with Node.js:** run `npm ci`, `npm run build` and `npm start`. The site listens on port 3000; use `npm start -- -p 8080` for another port. It needs a running Node.js server, so uploading files to basic shared hosting is not enough.

### Before moving it to vmitr.com

Member login and the member dashboard are not part of this code. They still run on the current vmitr.com, and this site links to `https://vmitr.com/login.html`. If this site takes over vmitr.com, those links would lead back to this site and members could not sign in. First move the member system to its own address, such as `members.vmitr.com`, then change:

- `memberLogin` in `lib/site.js`
- `/dashboard.html` in `next.config.mjs`

Other old addresses, such as `/about.html`, already redirect to the new pages. The redirects are in `next.config.mjs`.

## Where things are

- `app/`: one folder per page (home, about, membership, arambh, shubarambh, contact, login), plus `globals.css` with the brand colours at the top
- `components/`: the parts the pages are made of
- `data/`: the text for services, chapters (`plans.jsx`), team and member quotes. Most wording changes happen here.
- `lib/site.js`: phone number, WhatsApp number, email, address, map pin, member login link and the agency link in the footer
- `lib/motion.js`: page animations and smooth scrolling. With "reduce motion" on, the pages are static.
- `lib/light.js`: the moving green light (WebGL). `public/img/light*.jpg` are its still versions.
- `public/img/`: photos and logo

## Good to know

- **Services section:** there are two versions. `components/ServiceCards.jsx` is in use. `components/Services.jsx` is the earlier one, kept so it can be swapped back; a note in `app/page.jsx` says how.
- **Forms:** they open WhatsApp or the visitor's email app with the message filled in. The site stores nothing.
- **Photos:** `next/image` makes the smaller sizes. If you replace a photo with one of a different size, update `data/photos.js`.
- **Map:** `components/StreetMap.jsx` (colours in `lib/mapStyle.js`) uses MapLibre and the site's own tiles in `public/map`, so it needs no account or key. The tiles cover north-west Delhi and were made from Overture Maps / OpenStreetMap data (ODbL), so the credit on the map must stay. To move the pin, change `office` in `lib/site.js`. `public/img/map.webp` is the still version for browsers without WebGL.
- **Fonts:** Geist and Newsreader, both under the Open Font License. The licences are in `app/fonts`.
