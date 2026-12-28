import { addPaper, removePaper } from '@/app/(members)/actions/care';
import { Card, Empty, Field, Tag } from './Bits';
import Form from './Form';

const size = bytes => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);

/* A list of papers and links. `chapter` is the slug on a chapter's page; `editing` adds the Remove buttons. */
export const Papers = ({ rows, chapter, editing }) => (rows.length ? <ul className="list">{rows.map(row => (
  <li key={row.id}>
    <div className="who"><h3>{row.title}</h3>{row.about && <p>{row.about}</p>}<p>{[row.chapter ?? 'All of Vmitr', row.file_name && `${row.file_name}, ${size(row.size)}`].filter(Boolean).join(' · ')}</p></div>
    {row.audience === 'leaders' && <Tag>Leaders only</Tag>}
    {row.link ? <a className="btn plain small" href={row.link} target="_blank" rel="noopener nofollow">Open the link</a> : <a className="btn plain small" href={`/dashboard/library/${row.id}/file`}>Download</a>}
    {editing && <Form action={removePaper} className="buttons" submit="Remove" confirm="Yes, remove it" tone="plain small" quiet><input type="hidden" name="id" value={row.id} />{chapter && <input type="hidden" name="chapter" value={chapter} />}</Form>}
  </li>
))}</ul> : <Empty>Nothing here yet.</Empty>);

export const AddPaper = ({ chapter }) => (
  <Card title="Add something">
    <Form action={addPaper} submit="Add it" clear>
      {chapter && <input type="hidden" name="chapter" value={chapter} />}
      <Field label="Title"><input name="title" required maxLength={150} /></Field>
      <Field label="For"><select name="audience"><option value="everyone">Every member</option><option value="leaders">Leaders only</option></select></Field>
      <Field label="In one line" wide><input name="about" maxLength={500} /></Field>
      <Field label="File" hint="PDF, picture, Word, Excel, PowerPoint or text, up to 2.5 MB."><input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv" /></Field>
      <Field label="Or a link"><input name="link" inputMode="url" placeholder="https://" /></Field>
    </Form>
  </Card>
);
