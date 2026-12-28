import { at, forward } from '@/lib/app/api';

/* The card as a file that phones add to their contacts */
export const GET = async (request, { params }) => forward(at`/cards/${(await params).code}/contact`);
