import * as settings from '../settings/settings.model.js';
import { scoreParts } from './score-parts.js';
import * as model from './scores.model.js';

/* Turns one member's results into points. Newer members get smaller targets, for the time since they joined. */
function scoreOf(row, points) {
  const parts = Object.entries(scoreParts).map(([key, part]) => {
    const [worth, full] = points[key];
    const value = row[key] ?? 0;
    const target = key === 'attendance' ? full : Math.max(1, Math.round(full * row.share));
    return { key, ...part, worth, target, value, got: Math.round(worth * Math.min(1, value / target)) };
  });
  /* The one part that would add the most points */
  const next = parts.toSorted((a, b) => (b.worth - b.got) - (a.worth - a.got))[0];
  return { ...row, parts, next, score: parts.reduce((sum, part) => sum + part.got, 0) };
}

export async function ofMember(memberId) {
  const [{ points }, [row]] = await Promise.all([settings.get(), model.ofMember(memberId)]);
  return scoreOf(row, points);
}

/* The highest score first */
export async function ofChapter(chapterId) {
  const [{ points }, rows] = await Promise.all([settings.get(), model.ofChapter(chapterId)]);
  return rows.map(row => scoreOf(row, points)).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}
