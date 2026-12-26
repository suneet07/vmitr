'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { at, post, Problem } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

/* The first three are called by the payment button itself, not by a form */
const orProblem = async work => {
  try {
    return await work();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Problem) return { error: error.message };
    throw error;
  }
};

export async function startPayment(id, code) {
  return orProblem(() => post(at`/payments/${id}/order`, { code }));
}

const finish = work => orProblem(async () => {
  await work();
  revalidatePath('/', 'layout');
  return {};
});

export async function finishPayment(id, code, reply) {
  return finish(() => post(at`/payments/${id}/confirm`, { ...reply, code }));
}

/* For trying things out: finishes a payment without any money. The backend refuses it unless test mode is on. */
export async function pretendPayment(id, code) {
  return finish(() => post(at`/payments/${id}/pretend`, { code }));
}

export const askRenewal = action(form => post('/membership/renewal', fields(form)));

/* For Vmitr admins */
export const recordPayment = action(form => post(at`/admin/payments/${form.get('id')}/record`, fields(form)));
export const adminRenewal = action(form => post('/admin/payments/renewals', fields(form)));
export const cancelPayment = action(form => post(at`/admin/payments/${form.get('id')}/cancel`));
