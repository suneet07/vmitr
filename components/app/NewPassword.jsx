import { Field } from './Bits';

export default function NewPassword() {
  return (
    <>
      <Field label="Choose a password" hint="At least 10 characters."><input name="password" type="password" autoComplete="new-password" minLength={10} maxLength={72} required /></Field>
      <Field label="Type it again"><input name="again" type="password" autoComplete="new-password" minLength={10} maxLength={72} required /></Field>
    </>
  );
}
