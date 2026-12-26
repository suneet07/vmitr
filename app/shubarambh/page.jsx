import { WhatsappLogo } from '@phosphor-icons/react/dist/ssr';
import Button from '@/components/Button';
import Closing from '@/components/Closing';
import Go from '@/components/Go';
import Photo from '@/components/Photo';
import PlanPage from '@/components/PlanPage';
import Quote from '@/components/Quote';
import { voices } from '@/data/people';
import { shubarambh } from '@/data/plans';
import { whatsapp } from '@/lib/site';

export const metadata = {
  title: 'Shubarambh',
  description: 'Shubarambh, the Vmitr premium plan for agencies and professionals who need full-scale referral marketing tools.',
};

/* This member writes about the premium plan */
const member = voices.find(({ name }) => name === 'Sudhir Goyal');

export default function Shubarambh() {
  return (
    <PlanPage
      plan={shubarambh}
      title="Scale your business to new heights"
      intro="For agencies and professional marketers who need full-scale tools and elevated support to scale their referral performance."
      action="Get Shubarambh"
      lead="The full power of Vmitr's referral network"
      includes={['All Arambh Features', ...shubarambh.features]}
      tourTitle="Why choose Shubarambh"
    >
      <section className="one-voice wrap" aria-label="A member's experience"><Quote {...member} /></section>
      <Closing
        title="Let's elevate your business together"
        text="Our premium support team is ready to help you make the most of your Shubarambh membership."
        photo={<Photo name="group" alt="Members together after a chapter lunch" />}
      >
        <Button tone="white" icon={WhatsappLogo} href={whatsapp(shubarambh.message)}>Connect on WhatsApp</Button>
        <Go className="also" href="/arambh">Or see Arambh</Go>
      </Closing>
    </PlanPage>
  );
}
