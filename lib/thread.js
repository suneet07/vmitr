/* The amber line in "How to become a member". It runs through the middle of each photo;
   on narrow screens, where the steps are stacked, it runs straight down beside them. */
export const stackedSteps = '(max-width: 999px)';

/* The middle of each photo, measured from the box that holds the line. Offsets ignore animation. */
export function centres(box) {
  return [...box.querySelectorAll('.spot')].map(spot => {
    let x = spot.offsetWidth / 2, y = spot.offsetHeight / 2;
    for (let el = spot; el && el !== box; el = el.offsetParent) { x += el.offsetLeft; y += el.offsetTop; }
    return [x, y];
  });
}

export function drawThread(box) {
  const path = box.querySelector('.thread path');
  if (window.matchMedia(stackedSteps).matches) return path.setAttribute('d', `M 9 6 V ${box.offsetHeight - 6}`);
  const spots = centres(box);
  const edge = box.getBoundingClientRect().left + 60;
  const points = [[-edge, spots[0][1] + 150], ...spots, [box.offsetWidth + edge, spots.at(-1)[1] - 150]];
  path.setAttribute('d', points.slice(1).reduce((d, [x, y], i) => {
    const [fromX, fromY] = points[i];
    const middle = (fromX + x) / 2;
    return `${d} C ${middle} ${fromY} ${middle} ${y} ${x} ${y}`;
  }, `M ${points[0].join(' ')}`));
}
