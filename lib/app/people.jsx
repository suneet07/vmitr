/* One person in a dropdown of members */
export const personOption = person => (
  <option key={person.id} value={person.id}>
    {[person.name, person.company || person.category, person.elsewhere && `${person.elsewhere} chapter`].filter(Boolean).join(', ')}
  </option>
);
