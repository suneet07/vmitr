import { sendExcel } from '../../utils/excel.js';
import * as service from './payments.service.js';

export async function invoice(req, res) {
  res.json(await service.invoice(req.params.id, req.member, String(req.query.code ?? '')));
}

export async function openOrder(req, res) {
  res.json(await service.openOrder(req.params.id, req.member, req.data.code));
}

export async function confirm(req, res) {
  await service.confirm(req.params.id, req.member, req.data);
  res.status(204).end();
}

export async function pretend(req, res) {
  await service.pretend(req.params.id, req.member, req.data.code);
  res.status(204).end();
}

export async function webhook(req, res) {
  await service.webhook(req.body, req.get('x-razorpay-signature'));
  res.send('ok');
}

export async function membership(req, res) {
  res.json(await service.membership(req.member));
}

export async function askRenewal(req, res) {
  await service.askRenewal(req.member, req.data.years);
  res.status(201).json({ message: 'Ready to pay.' });
}

export async function list(req, res) {
  res.json(await service.list(req.query));
}

export async function download(req, res) {
  const { name, ...sheet } = await service.sheet(req.query);
  await sendExcel(res, name, sheet);
}

export async function record(req, res) {
  await service.recordPayment(req.member, req.params.id, req.data);
  res.json({ message: 'Recorded.' });
}

export async function renew(req, res) {
  await service.renew(req.member, req.data);
  res.status(201).json({ message: 'Renewed.' });
}

export async function cancel(req, res) {
  await service.cancel(req.params.id);
  res.json({ message: 'Cancelled.' });
}
