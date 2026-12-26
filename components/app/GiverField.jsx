'use client';

import { useState } from 'react';
import { Field } from './Bits';

/* Who brought the business: a member, or a typed name for a visitor or former member */
export default function GiverField({ people, value, name }) {
  const [giver, setGiver] = useState(value ?? '');
  return (
    <>
      <Field label="Who would you like to thank?"><select name="giver" required value={giver} onChange={event => setGiver(event.target.value)}><option value="">Choose a member</option>{people}<option value="other">Someone else</option></select></Field>
      {giver === 'other' && <Field label="Their name" hint="For example a visitor or a former member."><input name="giver_name" required maxLength={200} defaultValue={name} /></Field>}
    </>
  );
}
