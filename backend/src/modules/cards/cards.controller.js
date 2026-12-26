import * as service from './cards.service.js';

export async function show(req, res) {
  res.json(await service.find(req.params.code));
}

export async function contact(req, res) {
  const person = await service.find(req.params.code);
  res.set({ 'Content-Type': 'text/vcard; charset=utf-8', 'Content-Disposition': 'attachment; filename="contact.vcf"' });
  res.send(service.vcard(person));
}
