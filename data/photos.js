/* Real sizes of the files in public/img. Photos are always shown whole, at these proportions.
   The rest are 2400 x 1800. next/image makes the smaller copies each screen needs. */
const sizes = {
  chapter: [1920, 1057],
  table: [2400, 1082],
  award: [1600, 1066],
  group: [1280, 720],
  honey: [1200, 1600],
  cert: [552, 735],
  arun: [656, 883],
  ashok: [535, 720],
  yadvender: [603, 811],
  ruby: [951, 1280],
  neeraj: [751, 1011],
};

export const sizeOf = name => sizes[name] || [2400, 1800];
