import { WhatsappLogo } from '@phosphor-icons/react/dist/ssr';
import Button from '@/components/Button';
import Closing from '@/components/Closing';
import Go from '@/components/Go';
import PlanPage from '@/components/PlanPage';
import { arambh } from '@/data/plans';
import { whatsapp } from '@/lib/site';

export const metadata = {
  title: 'Arambh',
  description: 'Arambh, the Vmitr plan for individuals and small businesses starting in referral marketing.',
};

export default function Arambh() {
  return (
    <PlanPage
      plan={arambh}
      title="Your business journey begins here"
      intro="For individuals and small business owners looking to build a strong foundation in referral marketing and professional networking."
      action="Get started"
      lead="Essential tools, community access and offline meetup invitations"
      includes={arambh.features}
      tourTitle="What you get with Arambh"
    >
      <Closing title="Ready to begin your Arambh?" text="Join Vmitr's referral network and transform your business connections into real growth.">
        <Button tone="white" icon={WhatsappLogo} href={whatsapp(arambh.message)}>Connect on WhatsApp</Button>
        <Go className="also" href="/shubarambh">Or see Shubarambh</Go>
      </Closing>
    </PlanPage>
  );
}
