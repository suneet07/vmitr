import { paymentMethods, today } from '@/lib/app/format';
import { Field } from './Bits';
import Form from './Form';

/* Money that arrived in cash, by UPI, bank or cheque */
export const Methods = () => <Field label="How?"><select name="method" required>{Object.entries(paymentMethods).filter(([key]) => !['online', 'test'].includes(key)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>;

export const PaidForm = ({ action, children }) => (
  <Form action={action} submit="It is paid" quiet>{children}
    <Methods />
    <Field label="When?"><input type="date" name="paid_on" required max={today()} defaultValue={today()} /></Field>
    <Field label="Reference" wide><input name="reference" maxLength={100} placeholder="UPI or cheque number" /></Field>
  </Form>
);
