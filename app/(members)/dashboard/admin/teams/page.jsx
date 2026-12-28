import Teams from '@/components/app/Teams';
import { load } from '@/lib/app/api';
import { requireAdmin } from '@/lib/app/auth';

export const metadata = { title: 'Chapter teams' };

export default async function ChapterTeams() {
  await requireAdmin();
  const { chapters, can_change: change } = await load('/oversight/teams');
  return <Teams chapters={chapters} change={change} />;
}
