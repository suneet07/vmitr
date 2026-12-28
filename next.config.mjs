/* Page addresses used on the previous vmitr.com, so old links keep working */
const moved = {
  '/index.html': '/',
  '/index-2.html': '/',
  '/about.html': '/about',
  '/subscriptions.html': '/membership',
  '/subscription-1.html': '/arambh',
  '/subscription-2.html': '/shubarambh',
  '/contact.html': '/contact',
  '/login.html': '/login',
  '/subscriptions': '/membership', /* the page's address on this site until it was renamed */
  '/dashboard.html': 'https://vmitr.com/dashboard.html',
};

/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '4mb' } }, /* files attached to an email */
  images: { qualities: [75, 85] },
  redirects: async () => Object.entries(moved).map(([source, destination]) => ({ source, destination, permanent: false })),
};
