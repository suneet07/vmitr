import Door from '@/components/app/Door';
import { address, email } from '@/lib/site';

export const metadata = { title: 'Privacy notice', robots: { index: true } };

export default function Privacy() {
  return (
    <Door title="Privacy notice" reading>
      <p>This notice explains how Vmitr uses the details of its members and visitors.</p>
      <h2>What we keep</h2>
      <p>For members: name, business, category, phone number, email address, pictures, tax numbers if you add them, attendance, referrals, one-to-one meetings, the business you record, payments and invoices, event bookings, learning, testimonials, feedback, and the messages and group posts you write. For people who apply: the details on the form and our notes about the application. For visitors: name, business, phone number, email address if you give it, and the meeting you book.</p>
      <h2>Why we keep it</h2>
      <p>To run memberships and meetings, to pass referrals between members, and to contact you about them. We do not sell your details. Online payments go through Razorpay; we never see your card or bank login.</p>
      <h2>Who can see it</h2>
      <p>Signed-in members see each other’s business profile and contact details. Chapter leaders and Vmitr see attendance, visitors and how many entries a member adds. The amount of business you record is shown only to you; others see totals. Your PAN is shown only to you. Your score is shown to you and your chapter’s leaders, and your feedback to Vmitr. Private messages are shown only to you and the other person. People outside Vmitr see your contact card only if you switch it on.</p>
      <h2>If you give us someone else’s details</h2>
      <p>Before you pass on a referral or invite a visitor, make sure that person is happy for you to share their name and number.</p>
      <h2>Your choices</h2>
      <p>You can correct your profile yourself. You can ask us for a copy of your details, ask us to delete them, or withdraw your consent at any time. Write to <a className="text-link" href={`mailto:${email}`}>{email}</a> or to Vmitr, {address}. If a leak ever affects your details, we will tell you.</p>
    </Door>
  );
}
