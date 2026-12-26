'use client';

import { mailto, whatsapp } from '@/lib/site';

/* Opens WhatsApp, or the visitor's email app, with the details written out.
   Nothing is stored or sent by this website. */
export default function WhatsAppForm({ children, ...rest }) {
  const submit = event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = name => String(data.get(name) || '').trim();
    let text = `Hi, I am ${get('name')}`;
    if (get('business')) text += ` from ${get('business')}`;
    text += data.has('email') ? '.' : '. Interested in Joining Vmitr.';
    if (get('message')) text += `\n\n${get('message')}`;
    const reach = [get('phone') && `My phone: ${get('phone')}`, get('email') && `My email: ${get('email')}`].filter(Boolean);
    if (reach.length) text += `\n\n${reach.join('\n')}`;

    if (event.nativeEvent.submitter?.value === 'email') window.location.href = mailto(`Message from ${get('name')}`, text);
    else window.open(whatsapp(text), '_blank', 'noopener');
  };
  return <form onSubmit={submit} {...rest}>{children}</form>;
}
