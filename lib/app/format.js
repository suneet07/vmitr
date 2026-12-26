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
export const month = value => monthOnly.format(asDate(value));
export const moment = value => new Intl.DateTimeFormat('en-IN', { timeZone: zone, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(value);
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

export const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const referralStatus = { new: 'New', contacted: 'Contacted', no_reply: 'No reply yet', talking: 'In talks', won: 'Won', lost: 'Went elsewhere', not_fit: 'Not a good fit' };
export const businessKind = { new: 'New business', repeat: 'Repeat business', introduction: 'From introductions' };
export const visitorStatus = { invited: 'Invited', confirmed: 'Confirmed', attended: 'Attended', missed: 'Did not come', joined: 'Joined' };
export const marks = { present: 'Present', late: 'Late', substitute: 'Substitute', medical: 'Medical', absent: 'Absent' };
export const jobNames = { head: 'Chapter head', meetings: 'Meeting lead', visitors: 'Visitor host' };
export const planNames = { arambh: 'Arambh', shubarambh: 'Shubarambh' };
export const memberStatus = { active: 'Active', suspended: 'Suspended', left: 'Left' };
export const heat = ['', 'Just exploring', 'Interested', 'Keen', 'Wants a call', 'Ready to buy'];
