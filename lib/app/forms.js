import 'server-only';
import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { Problem } from './api';

/* Wraps a form action. The backend's message goes back to the form, and the pages under `place` are read again.
   Mistakes come back to the form too, and anything unexpected is logged. */
export const action = (run, place = '/dashboard') => async (previous, form) => {
  try {
    const answer = await run(form);
    revalidatePath(place, 'layout');
    return { done: answer?.message, share: answer?.share };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Problem) return { error: error.message };
    console.error(error);
    return { error: 'Something went wrong on our side. Nothing was saved. Please try again.' };
  }
};

/* A form's fields as one object. Name the fields that can have several values, such as a row of tick boxes. */
export const fields = (form, ...lists) => ({
  ...Object.fromEntries(form),
  ...Object.fromEntries(lists.map(name => [name, form.getAll(name)])),
});
