import { Field } from './Bits';

export default function NewPassword({ wide }) {
  return (
    <>
      <Field label={wide ? 'New password' : 'Choose a password'} hint="At least 10 characters." wide={wide}><input name="password" type="password" autoComplete="new-password" minLength={10} maxLength={72} required /></Field>
      <Field label="Type it again" wide={wide}><input name="again" type="password" autoComplete="new-password" minLength={10} maxLength={72} required /></Field>
    </>
  );
}
