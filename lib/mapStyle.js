/* The street map in the site's colours. Tiles are in public/map (see README). */

const grow = (...stops) => ['interpolate', ['exponential', 1.6], ['zoom'], ...stops];
const kind = (...names) => ['match', ['get', 'kind'], names, true, false];
const font = ['Geist Map'];

const road = (id, names, color, width, rest) => ({
  id, type: 'line', source: 'streets', 'source-layer': 'roads', filter: kind(...names),
  layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width }, ...rest,
});
const label = (id, layer, filter, size, layout = {}, paint = {}) => ({
  id, type: 'symbol', source: 'streets', 'source-layer': layer, filter,
  layout: { 'text-field': ['get', 'name'], 'text-font': font, 'text-size': size, 'text-letter-spacing': -.01, 'text-max-width': 8, ...layout },
  paint: { 'text-color': '#2b5a4e', 'text-halo-color': '#eef4f1', 'text-halo-width': 1.6, ...paint },
});

export const mapStyle = fontUrl => ({
  version: 8,
  'font-faces': { 'Geist Map': fontUrl },
  sources: {
    streets: {
      type: 'vector', tiles: ['streets://{z}/{x}/{y}'], minzoom: 10, maxzoom: 14,
      attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>, Overture Maps',
    },
  },
  layers: [
    { id: 'ground', type: 'background', paint: { 'background-color': '#e3eae7' } },
    { id: 'civic', type: 'fill', source: 'streets', 'source-layer': 'land', filter: kind('civic'), paint: { 'fill-color': '#d6e2dc' } },
    { id: 'green', type: 'fill', source: 'streets', 'source-layer': 'land', filter: kind('green'), paint: { 'fill-color': '#bcd8cb' } },
    { id: 'water', type: 'fill', source: 'streets', 'source-layer': 'water', filter: kind('area'), paint: { 'fill-color': '#9fcac0' } },
    { id: 'canals', type: 'line', source: 'streets', 'source-layer': 'water', filter: kind('line'), paint: { 'line-color': '#9fcac0', 'line-width': grow(11, 1, 14, 3, 17, 12) } },
    road('small', ['small'], '#f3f7f5', grow(13, .8, 15, 2.6, 18, 18), { minzoom: 13 }),
    road('third', ['third'], '#f8fbfa', grow(12, 1, 14, 3.4, 18, 24)),
    road('second-edge', ['second'], '#c3d5cd', grow(11, 1.6, 14, 6.5, 18, 34)),
    road('main-edge', ['main'], '#a9c8bc', grow(10, 1.8, 14, 9, 18, 42)),
    road('second', ['second'], '#ffffff', grow(11, 1, 14, 5, 18, 31)),
    road('main', ['main'], '#ffffff', grow(10, 1, 14, 7, 18, 39)),
    road('rail', ['rail'], '#93b3a7', grow(11, .6, 14, 1.4, 18, 4)),
    road('metro', ['metro'], '#f6a23c', grow(10, 1.4, 14, 2.6, 18, 6)),
    label('road-names', 'roads', ['has', 'name'], grow(13, 11, 17, 15), { 'symbol-placement': 'line', 'text-padding': 12, 'symbol-spacing': 420 }, { 'text-color': '#53625e' }),
    label('park-names', 'land', ['all', kind('green'), ['has', 'name']], 12, {}, { 'text-color': '#3c7463', 'text-opacity': ['step', ['zoom'], 0, 15, 1] }),
    { id: 'stations', type: 'circle', source: 'streets', 'source-layer': 'places', filter: kind('station'), minzoom: 12.5, paint: { 'circle-radius': grow(12, 3, 17, 7), 'circle-color': '#ffffff', 'circle-stroke-color': '#f6a23c', 'circle-stroke-width': 2.5 } },
    label('station-names', 'places', kind('station'), ['step', ['zoom'], 0, 13, 12.5], { 'text-anchor': 'left', 'text-offset': [.8, 0], 'text-justify': 'left' }),
    label('areas', 'places', kind('area'), grow(11, 12, 15, 19)),
  ],
});
