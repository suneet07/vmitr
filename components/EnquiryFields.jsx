import PhoneInput from '@/components/PhoneInput';

/* The four details every enquiry form asks for, so the homepage and Contact page always match */
export default function EnquiryFields() {
  return (
    <>
      <label>Your name<input name="name" type="text" autoComplete="name" required /></label>
      <label>Phone number<PhoneInput required /></label>
      <label>Company name<input name="company" type="text" autoComplete="organization" required /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
    </>
  );
}
