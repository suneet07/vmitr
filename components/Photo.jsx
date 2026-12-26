import Image from 'next/image';
import { sizeOf } from '@/data/photos';

/* Always drawn at its own proportions, so nobody is cropped out */
export default function Photo({ name, alt, sizes = '(max-width: 860px) 100vw, 50vw', ...rest }) {
  const [width, height] = sizeOf(name);
  return <Image src={`/img/${name}.webp`} alt={alt} width={width} height={height} sizes={sizes} quality={85} {...rest} />;
}
