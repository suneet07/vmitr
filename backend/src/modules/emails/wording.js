/* The emails Vmitr sends by itself. An admin can change the subject and text; words in {braces} are filled in. */
export const wording = {
  invitation: { title: 'Invitation to sign in', subject: 'Your Vmitr invitation', body: 'Hello {name},\n\nYour Vmitr member account is ready. Choose a password to get started. The link works for 7 days.', button: 'Open my account', secret: true },
  password: { title: 'New password', subject: 'Set a new Vmitr password', body: 'Hello {name},\n\nUse this link within one hour to set a new password. If you did not ask for it, you can ignore this email.', button: 'Set a new password', secret: true },
  referral: { title: 'New referral', subject: '{from} has a referral for you', body: 'Hello {name},\n\n{from} has passed you a referral. Their contact details are in your dashboard. A quick call usually works best.', button: 'See the referral' },
  visit_invitation: { title: 'Invitation to visit', subject: '{from} has invited you to a Vmitr meeting', body: 'Hello {name},\n\n{from} would like you to visit the {chapter} chapter of Vmitr and meet other business owners.\n\n{when}, {venue}', button: 'Confirm your visit' },
  visit_booked: { title: 'Visit confirmed', subject: 'Your visit to Vmitr is confirmed', body: 'Hello {name},\n\nWe look forward to meeting you at the {chapter} chapter on {when}.\n\nVenue: {venue}\n\nPlease bring your visiting cards.' },
  visit_reminder: { title: 'Reminder for visitors, a day before', subject: 'Your visit to Vmitr is tomorrow', body: 'Hello {name},\n\nWe look forward to meeting you at the {chapter} chapter tomorrow, {when}.\n\nVenue: {venue}\n\nPlease bring your visiting cards.' },
  visit_thanks: { title: 'Thank you after a visit', subject: 'Thank you for visiting Vmitr', body: 'Hello {name},\n\nThank you for visiting the {chapter} chapter. If you would like to become a member, you can apply here.', button: 'Apply to join' },
  visit_missed: { title: 'Visitor did not come', subject: 'We missed you at Vmitr', body: 'Hello {name},\n\nWe missed you at the {chapter} chapter. You are welcome at the next meeting.', button: 'Choose another date' },
  application: { title: 'Application received', subject: 'We received your Vmitr application', body: 'Hello {name},\n\nThank you for applying to the {chapter} chapter. You can follow your application with the link below.', button: 'Follow my application' },
  application_new: { title: 'New application, for the chapter', subject: '{from} has applied to {chapter}', body: 'Hello {name},\n\n{from} has applied to join the {chapter} chapter. Please look at the application.', button: 'See the application' },
  application_approved: { title: 'Application approved', subject: 'Your Vmitr application is approved', body: 'Hello {name},\n\nYour application to the {chapter} chapter is approved. The next step is on your application page.', button: 'Open my application' },
  application_declined: { title: 'Application declined', subject: 'Your Vmitr application', body: 'Hello {name},\n\nThank you for your interest in the {chapter} chapter. We cannot offer you a place this time.' },
  paid: { title: 'Payment received', subject: 'We received your payment of {amount}', body: 'Hello {name},\n\nThank you. We received {amount} for: {label}. Your invoice number is {invoice}.', button: 'See the invoice' },
  renewal: { title: 'Renewal reminder, 30, 7 and 0 days before', subject: 'Your Vmitr membership renews on {when}', body: 'Hello {name},\n\nYour membership renews on {when}. You can renew it in your dashboard.', button: 'Renew my membership' },
  renewal_late: { title: 'Renewal is late, after 7 days', subject: 'Your Vmitr membership was due on {when}', body: 'Hello {name},\n\nYour membership was due for renewal on {when}. Please renew it, or tell your chapter head if you need more time.', button: 'Renew my membership' },
  speaker: { title: 'Asked to speak', subject: 'You are the speaker on {when}', body: 'Hello {name},\n\nYour chapter would like you to speak at the meeting on {when}. Please confirm in your dashboard.', button: 'Answer' },
  speaker_reminder: { title: 'Reminder for speakers, 3 days before', subject: 'You speak at the meeting on {when}', body: 'Hello {name},\n\nYou are the speaker at the {chapter} meeting on {when}. Your topic: {topic}', button: 'See the meeting' },
  mentoring: { title: 'Weekly mentoring note, for 8 weeks', subject: 'Week {week} with your Vmitr mentor', body: 'Hello {name},\n\nThis week with {mentor}: {task}', button: 'See all 8 weeks' },
  testimonial: { title: 'New testimonial', subject: '{from} wrote you a testimonial', body: 'Hello {name},\n\n{from} wrote a testimonial about working with you.', button: 'Read it' },
  testimonial_asked: { title: 'Asked for a testimonial', subject: '{from} would like a testimonial', body: 'Hello {name},\n\n{from} would like a few words from you about working together.', button: 'Write it' },
  connection: { title: 'Connection request', subject: '{from} would like to connect', body: 'Hello {name},\n\n{from} from the {chapter} chapter would like to connect with you on Vmitr. Once connected, you can pass each other referrals.', button: 'Answer' },
  message: { title: 'New message', subject: '{from} sent you a message', body: 'Hello {name},\n\nYou have a new message from {from}.', button: 'Read it' },
  booking: { title: 'Event booked', subject: 'Your place at {event}', body: 'Hello {name},\n\nYour place at {event} is booked: {when}, {venue}.', button: 'See my events' },
  summary: { title: 'Meeting summary', subject: '{chapter}: the meeting on {when}', body: 'Hello {name},\n\nHere is what happened at the {chapter} meeting on {when}.\n\n{summary}', button: 'Open my dashboard' },
  feedback: { title: 'Asked for feedback, after 90 days and then twice a year', subject: 'How is Vmitr working for you?', body: 'Hello {name},\n\nHow happy are you with your membership? It takes one minute.', button: 'Tell us' },
};

export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? '');
export const fieldsOf = item => [...new Set(`${item.subject} ${item.body}`.match(/\{\w+\}/g))];
