'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { finishPayment, pretendPayment, startPayment } from '@/app/(members)/actions/pay';

const loadCheckout = () => new Promise((done, failed) => {
  if (window.Razorpay) return done();
  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.onload = done;
  script.onerror = () => failed(new Error('Razorpay did not load'));
  document.head.append(script);
});

/* Pays one open payment: through Razorpay, or as a pretend payment while test mode is on */
export default function Pay({ id, code, amount, online, test }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const run = async work => {
    setBusy(true);
    setError('');
    try {
      const answer = await work();
      if (answer?.error) setError(answer.error);
      else router.refresh();
    } catch {
      setError('That did not work. Please check your connection and try again.');
    }
    setBusy(false);
  };
  const pay = () => run(async () => {
    const [order] = await Promise.all([startPayment(id, code), loadCheckout()]);
    if (order.error) return order;
    return new Promise(done => {
      const window_ = new window.Razorpay({ ...order, name: 'Vmitr', theme: { color: '#066e5a' }, handler: reply => done(finishPayment(id, code, reply)), modal: { ondismiss: () => done({}) } });
      window_.open();
    });
  });

  return (
    <div className="pay">
      <div className="buttons">
        {online && <button type="button" className="btn" onClick={pay} disabled={busy}>{busy ? 'Please wait…' : `Pay ${amount}`}</button>}
        {test && <button type="button" className={online ? 'btn plain' : 'btn'} onClick={() => run(() => pretendPayment(id, code))} disabled={busy}>{busy ? 'Please wait…' : `Pretend to pay ${amount}`}</button>}
      </div>
      {test && <p className="quiet">Test mode: no money moves.</p>}
      {!online && !test && <p className="quiet">Online payment is not set up yet. Please pay Vmitr directly; they will mark it as paid here.</p>}
      {error && <p className="wrong" role="alert">{error}</p>}
    </div>
  );
}
