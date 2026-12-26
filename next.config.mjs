/* Page addresses used on the previous vmitr.com, so old links keep working */
const moved = {
  '/index.html': '/',
  '/index-2.html': '/',
  '/about.html': '/about',
  '/subscriptions.html': '/subscriptions',
  '/subscription-1.html': '/arambh',
  '/subscription-2.html': '/shubarambh',
  '/contact.html': '/contact',
  '/login.html': '/login',
  '/dashboard.html': 'https://vmitr.com/dashboard.html',
};

/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  images: { qualities: [75, 85] },
  redirects: async () => Object.entries(moved).map(([source, destination]) => ({ source, destination, permanent: false })),
};
