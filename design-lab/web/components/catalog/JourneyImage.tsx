import Image from 'next/image';

export function JourneyImage({ slug }: { slug: string }) {
  return (
    <span className="journey-image">
      <Image src={`/journeys/covers/${slug}.webp`} alt="" fill unoptimized />
    </span>
  );
}

export function JourneyIcon({ slug }: { slug: string }) {
  const icon = `url("/journeys/${slug}.webp")`;

  return (
    <span className="journey-icon" aria-hidden="true" style={{ maskImage: icon, WebkitMaskImage: icon }} />
  );
}
