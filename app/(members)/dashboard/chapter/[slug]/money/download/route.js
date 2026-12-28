import { at, forward } from '@/lib/app/api';

/* The chapter's payments or its money book, as an Excel file */
export const GET = async (request, { params }) => forward(at`/chapters/${(await params).slug}/money/download` + request.nextUrl.search);
