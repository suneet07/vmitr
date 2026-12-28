import { saveWording } from '../../../actions/rules';
import { Card, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Automatic emails' };

export default async function Wording() {
  const rows = await load('/admin/wording');
  return (
    <>
      <PageHead title="Automatic emails" />
      <Card><ul className="list">{rows.map(({ key, usual, own, fields }) => { const row = own ?? usual; return (
        <li key={key}><details className="who"><summary><strong>{usual.title}</strong> {own && <Tag>Changed</Tag>} {own?.active === false && <Tag kind="late">Off</Tag>}</summary>
          <Form key={JSON.stringify(own)} action={saveWording}><input type="hidden" name="key" value={key} />
            <Field label="Subject" wide><input name="subject" required maxLength={200} defaultValue={row.subject} /></Field>
            <Field label="Text" hint={`You can use ${fields.join(', ')}.${usual.button ? ` A button, “${usual.button}”, comes after the text.` : ''}`} wide><textarea name="body" required rows={8} maxLength={4000} defaultValue={row.body} /></Field>
            {!usual.secret && <label className="tick wide"><input type="checkbox" name="active" value="yes" defaultChecked={own?.active !== false} />Send this email</label>}
            <div className="buttons"><button className="btn">Save</button>{own && <button className="btn plain" name="step" value="reset">Use the original again</button>}</div>
          </Form></details></li>
      ); })}</ul></Card>
    </>
  );
}
