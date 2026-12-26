import { saveCard } from '../../actions/network';
import { Card, PageHead } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import Form from '@/components/app/Form';
import Qr from '@/components/app/Qr';
import { requireChapterMember } from '@/lib/app/auth';
import { whatsappTo } from '@/lib/app/format';
import { siteUrl } from '@/lib/app/people';

export const metadata = { title: 'My contact card' };

export default async function MyCard() {
  const me = await requireChapterMember();
  const href = `${siteUrl()}/card/${me.invite_code}`;
  return (
    <>
      <PageHead title="My contact card" />
      <div className="grid">
        <Card className="w6" title="Who can open it">
          <Form action={saveCard} submit="Save"><label className="tick wide"><input type="checkbox" name="card_public" value="yes" defaultChecked={me.card_public} /><span>Anyone with the link can see my card<br /><small>It shows your name, business, category, photo, phone, email and website. Your name and business also appear on your chapter’s public page.</small></span></label></Form>
        </Card>
        <Card className="w6" title="Share it">{me.card_public ? <><Qr text={href} label="QR code for your contact card" /><p className="quiet" style={{ margin: '12px 0' }}>Let people scan this, or send them the link.</p><div className="share"><a className="btn whatsapp" href={whatsappTo('', `My contact details: ${href}`)} target="_blank" rel="noopener">Share on WhatsApp</a><CopyButton text={href} label="Copy the link" /><a className="btn plain" href={href}>Open my card</a></div></> : <p className="quiet">Turn the card on to get its QR code and link.</p>}</Card>
      </div>
    </>
  );
}
