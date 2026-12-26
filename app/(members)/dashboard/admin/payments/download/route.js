import { forward } from '@/lib/app/api';

/* Every received payment with its tax, as an Excel file for the accountant */
export const GET = request => forward(`/admin/payments/download${request.nextUrl.search}`);
