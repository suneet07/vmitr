export const phone = { label: '+91 98111 44064', href: 'tel:+919811144064', whatsapp: '919811144064' };
export const email = 'support@vmitr.com';
export const address = '314/11 Pitampura, New Delhi, Delhi 110034';
/* The pin on the maps (homepage and Contact page). Google Maps places the address above in KU Block, Pitampura, so the pin
   stands there until the exact spot is confirmed. To move it, change these two numbers
   (in Google Maps, right-click the office to copy them: latitude first). */
export const office = { lat: 28.7107, lng: 77.1453 };
export const mapLink = 'https://www.google.com/maps/search/?api=1&query=314%2F11+Pitampura+Delhi+110034';

/* The agency credited in the footer */
export const agency = { name: 'Let’s Digital Marketing', href: 'https://www.letsdigitalmarketing.com/' };

/* The member dashboard still runs on the existing Vmitr system */
export const memberLogin = 'https://vmitr.com/login.html';

export const whatsapp = (text = 'Interested in Joining Vmitr') => `https://wa.me/${phone.whatsapp}?text=${encodeURIComponent(text)}`;
export const mailto = (subject, body) => `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
