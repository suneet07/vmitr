import Teams from '@/components/app/Teams';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Chapter teams' };

export default async function ChapterTeams() {
  const { chapters, can_change: change } = await load('/oversight/teams');
  return <Teams chapters={chapters} change={change} />;
}
