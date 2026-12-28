import { forward } from '@/lib/app/api';

/* The member's activity as an Excel file */
export const GET = () => forward('/history/download');
