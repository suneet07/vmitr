import { Briefcase, CalendarCheck, UserCheck } from '@phosphor-icons/react/dist/ssr';

export const ways = [
  { title: 'Expert Team', text: 'Our team consists of experienced professionals who work with passion, delivering high-quality projects.', photo: 'pitch', alt: 'A member speaking to the table at a meeting' },
  { title: 'Innovative Solutions', text: 'We offer unique and creative approaches that help your business stand out in the market and achieve success.', photo: 'hall', alt: 'Delegates listening at a full session' },
  { title: 'Client Focus', text: 'We prioritize client needs, deeply understanding them to create tailored solutions for maximum results.', photo: 'lunch', alt: 'Two members talking over lunch' },
];

/* Each row fills the page width; every photo keeps its own shape */
export const gallery = [
  [['cert', 'Members presenting a certificate'], ['board', 'Members around a boardroom table'], ['hall', 'Delegates listening at a full session']],
  [['lunch', 'Two members sharing a meal'], ['group', 'Members together after a chapter lunch'], ['award', 'Two members with an award plaque']],
  [['pitch', 'A member introducing his business to the table'], ['honey', 'Three members with a framed award'], ['table', 'Members at a long table during a chapter meeting']],
];

export const figures = [
  { icon: CalendarCheck, value: 257, label: 'Offline meetups' },
  { icon: UserCheck, value: 45, label: 'Unique customers' },
  { icon: Briefcase, value: 57, label: 'Completed projects' },
];
