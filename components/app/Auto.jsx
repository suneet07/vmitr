'use client';

import { startTransition, useActionState } from 'react';
import { useRouter } from 'next/navigation';

/* A dropdown that saves as soon as it changes */
export function AutoSave({ action, name, value, options, label, hidden }) {
  const [state, send, busy] = useActionState(action, {});
  const change = event => {
    const data = new FormData();
    Object.entries({ ...hidden, [name]: event.target.value }).forEach(([key, item]) => data.set(key, item));
    startTransition(() => send(data));
  };
  return (
    <span className="auto">
      <select key={value + (state.error ?? '')} className={`status ${value}`} aria-label={label} defaultValue={value} onChange={change} disabled={busy}>
        {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      {state.error && <small className="wrong" role="alert">{state.error}</small>}
    </span>
  );
}

/* A dropdown that opens another address */
export function AutoOpen({ value, options, label }) {
  const router = useRouter();
  return (
    <select className="pick" aria-label={label} value={value} onChange={event => router.push(event.target.value)}>
      {options.map(option => <option key={option.href} value={option.href}>{option.label}</option>)}
    </select>
  );
}
