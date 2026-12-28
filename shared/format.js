/* Wording and formats shared by the server and the browser */
const zone = 'Asia/Kolkata';
const asDate = value => new Date(`${value}T00:00:00Z`);
const make = options => new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...options });
const short = make({ day: 'numeric', month: 'short', year: 'numeric' });
const long = make({ weekday: 'long', day: 'numeric', month: 'long' });
const monthOnly = make({ month: 'short' });

export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date());
export const addDays = (date, days) => new Date(asDate(date).getTime() + days * 864e5).toISOString().slice(0, 10);
export const day = value => (value ? short.format(asDate(value)) : '');
export const longDay = value => long.format(asDate(value));
export const monthYear = value => make({ month: 'long', year: 'numeric' }).format(asDate(value));
export const month = value => monthOnly.format(asDate(value));
export const moment = value => new Intl.DateTimeFormat('en-IN', { timeZone: zone, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
export const time = value => {
  const [h, m] = value.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};
export const number = value => Number(value).toLocaleString('en-IN');
export const rupees = value => `₹${number(value)}`;
export const plural = (count, one, many = `${one}s`) => `${number(count)} ${count === 1 ? one : many}`;

/* Phone numbers are stored as +919811100000 */
export const phoneText = value => value.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');
export const whatsappTo = (phone, text) => `https://wa.me/${phone ? phone.replace(/\D/g, '') : ''}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const smsTo = (phone, text) => `sms:${phone ?? ''}?body=${encodeURIComponent(text)}`;

export const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const referralStatus = { new: 'New', contacted: 'Contacted', no_reply: 'No reply yet', talking: 'In talks', won: 'Won', lost: 'Went elsewhere', not_fit: 'Not a good fit', private: 'Kept private' };
export const businessKind = { new: 'New business', repeat: 'Repeat business', introduction: 'From introductions' };
export const visitorStatus = { invited: 'Invited', confirmed: 'Confirmed', attended: 'Attended', missed: 'Did not come', joined: 'Joined' };
export const marks = { present: 'Present', late: 'Late', substitute: 'Substitute', medical: 'Medical', absent: 'Absent' };
export const jobNames = { head: 'Chapter head', meetings: 'Meeting lead', visitors: 'Visitor host', joining: 'Membership lead', growth: 'Growth lead', page: 'Page editor', money: 'Treasurer', learning: 'Education coordinator' };
export const jobWork = { head: 'runs everything in the chapter', meetings: 'takes attendance and sees reports', visitors: 'follows up visitors', joining: 'looks at applications and renewals, and pairs mentors', growth: 'sets goals, plans speakers, fills open categories', page: 'edits the chapter’s public page, news and documents', money: 'follows up payments and keeps the chapter’s money book', learning: 'plans the learning topic and gives out training' };
export const applicationStatus = { new: 'New', recommended: 'Recommended', approved: 'Approved, waiting for payment', joined: 'Joined', declined: 'Declined', withdrawn: 'Withdrawn' };
export const paymentMethods = { cash: 'Cash', upi: 'UPI', bank: 'Bank transfer', cheque: 'Cheque', online: 'Online', test: 'Test payment' };
export const learningKinds = { course: 'Course', event: 'Event', book: 'Book', podcast: 'Podcast', workshop: 'Workshop' };
export const stageNames = { planned: 'Planned', forming: 'Forming', running: 'Running' };
export const healthNames = { strong: 'Strong', steady: 'Steady', weak: 'Needs help' };
export const goalKinds = { referrals: 'Referrals given', meets: 'One-to-ones', visitors: 'Visitors who came', learning: 'Learning hours' };
/* Money with paise, as invoices show it */
export const money = value => `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const memberStatus = { active: 'Active', suspended: 'Suspended', left: 'Left' };
export const heat = ['', 'Just exploring', 'Interested', 'Keen', 'Wants a call', 'Ready to buy'];
