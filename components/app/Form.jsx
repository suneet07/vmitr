'use client';

import { startTransition, useActionState, useContext, useEffect, useRef } from 'react';
import { smsTo, whatsappTo } from '@/lib/app/format';
import CopyButton from './CopyButton';
import { ViewOnly } from './ViewOnly';
import WhatsAppIcon from '../WhatsAppIcon';

/* A form that keeps what was typed when something needs fixing, and shows the answer in place.
   `clear` empties it after a success; `confirm` asks once more before sending. */
export default function Form({ action, children, submit, className = 'form', clear, quiet, tone = '' }) {
  const [state, send, busy] = useActionState(action, {});
  const locked = useContext(ViewOnly);
  const form = useRef(null);
  const answer = useRef(null);

  useEffect(() => {
    if (state.done && clear) form.current?.reset();
    if (state.error) answer.current?.focus();
  }, [state, clear]);

  const submitted = event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget, event.nativeEvent.submitter);
    startTransition(() => send(data));
  };

  if (locked) return <fieldset className={`${className} locked`} disabled>{children}</fieldset>;

  return (
    <form ref={form} className={className} onSubmit={submitted} aria-busy={busy}>
      {children}
      {submit && <button className={`btn ${tone}`} disabled={busy}>{busy ? 'Saving…' : submit}</button>}
      {state.error && <p ref={answer} className="wrong" role="alert" tabIndex={-1}>{state.error}</p>}
      {state.done && !quiet && <p className="right" role="status">{state.done}</p>}
      {state.share && (
        <div className="share">
          <a className="btn whatsapp" href={whatsappTo(state.share.phone, state.share.text)} target="_blank" rel="noopener"><WhatsAppIcon />Send by WhatsApp</a>
          <a className="btn plain" href={smsTo(state.share.phone, state.share.text)}>Send by SMS</a>
          <CopyButton text={state.share.href ?? state.share.text} label={state.share.href ? 'Copy the link' : 'Copy the message'} />
        </div>
      )}
    </form>
  );
}
