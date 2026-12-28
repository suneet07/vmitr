import QRCode from 'qrcode';

/* A QR code drawn on our own server, so the link is not shared with anyone */
export default async function Qr({ text, label }) {
  const svg = await QRCode.toString(text, { type: 'svg', margin: 1, color: { dark: '#04352c' } });
  return <div className="qr" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />;
}
