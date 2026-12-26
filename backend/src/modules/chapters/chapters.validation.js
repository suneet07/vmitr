import { clock, link, text, whole, yes } from '../../utils/checks.js';

export const chapter = body => ({
  name: text(body, 'name', 'the chapter name', { max: 80 }),
  area: text(body, 'area', 'the area', { max: 80, optional: true }),
  meeting_day: whole(body, 'meeting_day', 'the meeting day', 0, 6),
  meeting_time: clock(body, 'meeting_time', 'the meeting time'),
  venue: text(body, 'venue', 'the venue', { max: 300 }),
  map_link: link(body, 'map_link', 'the map link') || null,
  active: yes(body, 'active'),
});

export const about = body => ({ about: text(body, 'about', 'the text', { max: 3000, optional: true }) });
