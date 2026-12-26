'use client';

/* Takes digits and nothing else, whether typed, pasted or filled in by the browser.
   10 digits, or up to 15 with a country code. */
const digitsOnly = event => {
  const input = event.currentTarget;
  const clean = text => text.replace(/\D/g, '').slice(0, 15);
  if (clean(input.value) === input.value) return;
  const caret = clean(input.value.slice(0, input.selectionStart)).length;
  input.value = clean(input.value);
  input.setSelectionRange(caret, caret);
};

export default function PhoneInput(props) {
  return (
    <input
      name="phone"
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      pattern="[0-9]{10,15}"
      title="Enter at least 10 digits, numbers only"
      onInput={digitsOnly}
      {...props}
    />
  );
}
