import { Briefcase, CalendarCheck, UserCheck, UsersThree } from '@phosphor-icons/react/dist/ssr';

export const figures = [
  { icon: CalendarCheck, value: 257, label: 'Offline meetups' },
  { icon: UsersThree, value: 100, label: 'Business delegates' },
  { icon: Briefcase, value: 57, label: 'Completed projects' },
  { icon: UserCheck, value: 45, label: 'Unique customers' },
];

/* The three cards in components/ServiceCards.jsx */
export const serviceCards = [
  { title: 'Business Beyond Boundaries', text: 'Connect with 100+ business delegates and unlock growth opportunities, in a collaborative environment where businesses can innovate and grow without limitations.', photo: 'pitch', alt: 'A member introducing his business to the table' },
  { title: 'Growth Through Networking', text: 'Invite co-creators and allow them to work on business growth. Build lasting relationships in an ethics-driven and transparent network.', photo: 'group', alt: 'Members together after a chapter lunch' },
  { title: 'Knowledge and Skill Development', text: 'Learn from industry leaders through structured training and mentorship programs.', photo: 'hall', alt: 'A full hall of delegates at a Vmitr session' },
];

/* For the earlier services section, components/Services.jsx, which is switched off in app/(site)/page.jsx */
export const services = [
  { title: 'Business Beyond Boundaries', text: 'Connect with 100+ business delegates and unlock growth opportunities, in a collaborative environment without limitations.', photo: 'board', alt: 'Vmitr members around a boardroom table' },
  { title: 'Growth Through Networking', text: 'Invite co-creators and allow them to work on business growth.', photo: 'lunch', alt: 'Two members talking over lunch at a meetup' },
  { title: 'Knowledge and Skill Development', text: 'Learn from industry leaders through structured training and mentorship programs.', photo: 'hall', alt: 'A full hall of delegates at a Vmitr session' },
  { title: 'Trusted Community', text: 'Build lasting relationships in an ethics-driven and transparent network.', photo: 'pitch', alt: 'A member introducing his business to the table' },
];

export const benefits = ['Reliable Service', 'Custom Solutions', '24/7 Availability', 'Expert Guidance', 'Innovative Approach', 'Satisfaction Guaranteed', 'Industry Experience', 'Comprehensive Support', 'Cutting-Edge Technology', 'Tailored Strategies', 'Proven Track Record', 'Global Reach', 'Cost Efficiency'];

export const meetups = [
  ['cert', 'Members presenting a certificate'],
  ['pitch', 'A member introducing his business to the table'],
  ['award', 'Two members with an award plaque'],
  ['hall', 'Delegates listening at a full session'],
  ['table', 'Members at a long table during a chapter meeting'],
  ['honey', 'Three members with a framed award'],
  ['board', 'Members in discussion around a boardroom table'],
  ['lunch', 'Two members sharing a meal'],
  ['group', 'Members together after a chapter lunch'],
];

export const joining = [
  { photo: 'group', alt: 'Members together after a chapter lunch', title: 'Receive an invitation', text: 'Become part of an exclusive network by receiving an invitation to a Vmitr chapter.' },
  { photo: 'lunch', alt: 'Two members talking over lunch', title: 'Meet the members', text: 'Connect with dynamic professionals and explore new opportunities for growth and collaboration.' },
  { photo: 'award', alt: 'Two members with an award plaque', title: 'Choose your chapter', text: 'Start with Arambh or scale up with Shubarambh.' },
];
