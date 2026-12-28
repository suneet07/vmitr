import { at, forward } from '@/lib/app/api';

/* A paper from the library, always as a download */
export const GET = async (request, { params }) => forward(at`/library/${(await params).id}/file`);
