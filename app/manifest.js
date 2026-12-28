/* What a phone or computer needs to install Vmitr as an app. The icons are in public/app. */
export default function manifest() {
  const icon = (size, purpose) => ({ src: `/app/icon${purpose === 'maskable' ? '-full' : ''}-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose });
  const shortcut = (name, url) => ({ name, url, icons: [icon(192, 'any')] });
  return {
    id: '/',
    name: 'Vmitr',
    short_name: 'Vmitr',
    description: 'Referrals, meetings and members of Vmitr, a business networking company in Delhi.',
    lang: 'en-IN',
    start_url: '/start',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    categories: ['business'],
    icons: [icon(192, 'any'), icon(512, 'any'), icon(192, 'maskable'), icon(512, 'maskable')],
    screenshots: [
      { src: '/app/phone.jpg', sizes: '780x1560', type: 'image/jpeg', form_factor: 'narrow', label: 'Vmitr on a phone' },
      { src: '/app/computer.jpg', sizes: '1440x900', type: 'image/jpeg', form_factor: 'wide', label: 'Vmitr on a computer' },
    ],
    shortcuts: [shortcut('Add an entry', '/dashboard/add'), shortcut('Referrals', '/dashboard/referrals'), shortcut('Meetings', '/dashboard/meetings'), shortcut('Members', '/dashboard/members')],
  };
}
