'use server';

import { at, post } from '@/lib/app/api';
import { action, fields } from '@/lib/app/forms';

/* The public form for visiting a meeting */
export const bookVisit = action(form => post(at`/public/chapters/${form.get('chapter')}/visits`, fields(form)));
