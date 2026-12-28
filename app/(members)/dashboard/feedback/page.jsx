import { giveFeedback } from '../../actions/network';
import { Card, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireMember } from '@/lib/app/auth';

export const metadata = { title: 'Feedback' };

export default async function Feedback() {
  await requireMember();
  return (
    <>
      <PageHead title="How is Vmitr working for you?" />
      <Card><Form action={giveFeedback} submit="Send" clear>
        <fieldset className="wide"><legend>How happy are you with your membership?</legend><div className="choices">{['Unhappy', 'Not very happy', 'It is fine', 'Happy', 'Very happy'].map((label, index) => <label key={label}><input type="radio" name="score" value={index + 1} required />{label}</label>)}</div></fieldset>
        <Field label="What should we do better? (optional)" hint="Vmitr admins can see who wrote this. Your chapter cannot." wide><textarea name="comment" maxLength={1000} /></Field>
      </Form></Card>
    </>
  );
}
