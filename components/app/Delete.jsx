'use client';

import { useState } from 'react';
import Form from './Form';

/* Asks once more before deleting an entry */
export default function Delete({ action, kind, id }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="btn danger" onClick={() => setSure(true)}>Delete this entry</button>;
  return (
    <Form action={action} className="buttons" submit="Yes, delete it" tone="danger">
      <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} />
      <button type="button" className="btn plain" onClick={() => setSure(false)}>Keep it</button>
    </Form>
  );
}
