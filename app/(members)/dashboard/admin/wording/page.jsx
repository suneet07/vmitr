import { saveWording } from '../../../actions/rules';
import { Card, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { fieldsOf, wording } from '@/lib/app/wording';

export const metadata = { title: 'Automatic emails' };

export default async function Wording() {
  await requireAdmin();
  const own = Object.fromEntries((await sql`select * from wording`).map(row => [row.key, row]));
  return (
    <>
      <PageHead title="Automatic emails" />
      <Card><ul className="list">{Object.entries(wording).map(([key, usual]) => { const row = own[key] ?? usual; return (
        <li key={key}><details className="who"><summary><strong>{usual.title}</strong> {own[key] && <Tag>Changed</Tag>} {own[key]?.active === false && <Tag kind="late">Off</Tag>}</summary>
          <Form key={JSON.stringify(own[key])} action={saveWording}><input type="hidden" name="key" value={key} />
            <Field label="Subject" wide><input name="subject" required maxLength={200} defaultValue={row.subject} /></Field>
            <Field label="Text" hint={`You can use ${fieldsOf(usual).join(', ')}.${usual.button ? ` A button, “${usual.button}”, comes after the text.` : ''}`} wide><textarea name="body" required rows={8} maxLength={4000} defaultValue={row.body} /></Field>
            {!usual.secret && <label className="tick wide"><input type="checkbox" name="active" value="yes" defaultChecked={own[key]?.active !== false} />Send this email</label>}
            <div className="buttons"><button className="btn">Save</button>{own[key] && <button className="btn plain" name="step" value="reset">Use the original again</button>}</div>
          </Form></details></li>
      ); })}</ul></Card>
    </>
  );
}
