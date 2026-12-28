import { saveNews } from '@/app/(members)/actions/plan';
import { day } from '@/lib/app/format';
import { Card, Empty, Field, Tag } from './Bits';
import Form from './Form';
import Sure from './Sure';

/* Writes news for one chapter, or for all of Vmitr when no chapter is given */
export default function NewsEditor({ rows, slug = '' }) {
  const form = row => (
    <Form action={saveNews} clear={!row}>
      <input type="hidden" name="chapter" value={slug} />{row && <input type="hidden" name="id" value={row.id} />}
      <Field label="Title" wide><input name="title" required maxLength={150} defaultValue={row?.title} /></Field>
      <Field label="Text" wide><textarea name="body" required maxLength={4000} defaultValue={row?.body} /></Field>
      <label className="tick wide"><input type="checkbox" name="is_public" value="yes" defaultChecked={row?.is_public} />Also show it on {slug ? 'the chapter’s public page' : 'every chapter’s public page'}</label>
      <div className="buttons"><button className="btn">{row ? 'Save' : 'Publish'}</button>{row && <Sure className="btn plain" yes="Yes, delete it" name="step" value="delete" formNoValidate>Delete</Sure>}</div>
    </Form>
  );
  return (
    <>
      <Card title="Write news">{form()}</Card>
      <Card title="Published">{rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><div className="who"><h3>{row.title}</h3><p>{day(row.published_on)}</p></div>{row.is_public ? <Tag kind="won">Public</Tag> : <Tag>Members only</Tag>}<details style={{ flexBasis: '100%' }}><summary className="text-link">Edit</summary>{form(row)}</details></li>)}</ul> : <Empty>Nothing yet.</Empty>}</Card>
    </>
  );
}
