import { requireChapterMember } from '@/lib/app/auth';
import { excel } from '@/lib/app/excel';
import { today } from '@/lib/app/format';
import { weekByWeek } from '@/lib/app/history';

export async function GET() {
  const me = await requireChapterMember();
  const { columns, rows } = await weekByWeek(me.id, 104);
  return excel(`my-activity-${today()}`, columns, rows);
}
