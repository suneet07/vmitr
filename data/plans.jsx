import { CalendarCheck, ChartBar, ChartLineUp, ChatsCircle, Crown, GraduationCap, Handshake, Headset, Megaphone, PresentationChart, ShieldCheck, Toolbox, UsersThree } from '@phosphor-icons/react/dist/ssr';

export const arambh = {
  name: 'Arambh',
  href: '/arambh',
  message: 'Interested in the Arambh chapter',
  features: ['Referral Dashboard Access', 'Basic Marketing Toolkit', 'Offline Meetups & Networking Events', 'Community Webinars & Seminars', 'Member Directory Listing', 'WhatsApp Group Access', 'Monthly Business Insights Newsletter'],
  highlights: ['Referral Dashboard Access', 'Basic Marketing Toolkit', 'Offline Meetups', 'Community Webinars & Seminars'],
  summary: 'Tailored for individuals and small business owners looking to build a strong foundation in referral marketing.',
  short: 'For individuals and small business owners looking to build a strong foundation in referral marketing.',
  points: [
    { icon: UsersThree, title: 'Build your network', text: 'Connect with 100+ business delegates and unlock new growth opportunities through structured meetups.' },
    { icon: GraduationCap, title: 'Learn and grow', text: 'Attend community webinars and seminars led by industry experts to sharpen your business skills.' },
    { icon: ShieldCheck, title: 'Trusted community', text: 'Be part of an ethics-driven and transparent network that values lasting business relationships.' },
  ],
  tour: [
    { icon: <ChartLineUp className="icon" />, title: 'Referral Dashboard', text: 'Access a personalized dashboard to track your referrals, connections, and business opportunities with real-time insights.', photo: 'pitch', alt: 'A member introducing his business to the table' },
    { icon: <UsersThree className="icon" />, title: 'Offline Meetups', text: 'Join regular in-person networking events and chapter meetings. Build genuine relationships through face-to-face interactions.', photo: 'lunch', alt: 'Two members talking over lunch at a meetup' },
    { icon: <Toolbox className="icon" />, title: 'Marketing Toolkit', text: 'Get access to essential marketing resources, templates, and guides to promote your business effectively within the Vmitr ecosystem.', photo: 'board', alt: 'Members around a boardroom table' },
    { icon: <PresentationChart className="icon" />, title: 'Community Webinars', text: 'Participate in exclusive community webinars and seminars featuring industry leaders to accelerate your business growth.', photo: 'hall', alt: 'Delegates listening at a full session' },
  ],
  figures: [
    { icon: UsersThree, value: 100, label: 'Active members' },
    { icon: CalendarCheck, value: 50, label: 'Meetups hosted' },
    { icon: Handshake, value: 200, label: 'Referrals generated' },
  ],
};

export const shubarambh = {
  name: 'Shubarambh',
  href: '/shubarambh',
  message: 'Interested in the Shubarambh premium chapter',
  features: ['Advanced Analytics Dashboard', 'Dedicated Account Manager', 'Priority Offline Meetups & VIP Events', 'Premium Marketing Suite', 'Business Spotlight & Featured Listings', '1-on-1 Business Consultation', 'Priority Customer Support'],
  highlights: ['All Arambh Features', 'Advanced Analytics Dashboard', 'Dedicated Account Manager', 'Offline Meetups'],
  summary: 'Designed for agencies and professional marketers who need full-scale tools and elevated support to scale their referral performance.',
  short: 'Recommended for agencies and professional marketers who need full-scale tools and elevated support.',
  points: [
    { icon: ChartBar, title: 'Advanced analytics', text: 'Get deep insights into your referral performance, track conversions, and optimize your networking strategy with data-driven decision making.' },
    { icon: Headset, title: 'Dedicated account manager', text: 'Your personal account manager ensures you get the most out of your membership with tailored guidance and strategic support.' },
  ],
  tour: [
    { icon: <ChartBar className="icon" />, title: 'Advanced Analytics', text: 'Go beyond basic metrics. Track referral conversion rates, identify your top-performing connections, and get actionable insights to scale your network.', photo: 'board', alt: 'Members in discussion around a boardroom table' },
    { icon: <Headset className="icon" />, title: 'Dedicated Account Manager', text: 'Get personalized attention from a dedicated account manager who understands your business goals and helps you maximize your membership value.', photo: 'lunch', alt: 'Two members in conversation over lunch' },
    { icon: <Crown className="icon" />, title: 'VIP Events & Priority Access', text: 'Enjoy priority seating at offline meetups, exclusive access to VIP networking events, and first-in-line opportunities for new programs and partnerships.', photo: 'hall', alt: 'Delegates seated at a full session' },
    { icon: <Megaphone className="icon" />, title: 'Business Spotlight', text: 'Get featured prominently in our member directory, newsletters, and social media channels. Amplify your brand visibility across the entire Vmitr network.', photo: 'award', alt: 'Two members with an award plaque' },
    { icon: <ChatsCircle className="icon" />, title: '1-on-1 Consultation', text: 'Receive personalized business consultation sessions with industry experts to refine your strategy, identify growth areas, and accelerate your success.', photo: 'pitch', alt: 'A member introducing his business to the table' },
  ],
  figures: [
    { icon: UsersThree, value: 100, label: 'Active members' },
    { icon: Crown, value: 50, label: 'VIP events' },
    { icon: Handshake, value: 500, label: 'Referrals generated' },
  ],
};
