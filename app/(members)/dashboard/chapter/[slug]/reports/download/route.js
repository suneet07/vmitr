import { at, forward } from '@/lib/app/api';

/* The report as an Excel file */
export const GET = async (request, { params }) => forward(at`/chapters/${(await params).slug}/reports/download` + request.nextUrl.search);
