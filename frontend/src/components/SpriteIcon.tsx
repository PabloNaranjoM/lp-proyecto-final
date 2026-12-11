import { getSpriteSvg } from '../assets/sprites';

interface SpriteIconProps {
  sprite: string;
  className?: string;
  label?: string;
}

export function SpriteIcon({ sprite, className = '', label }: SpriteIconProps) {
  return (
    <span
      className={`pixel-art ${className}`.trim()}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: getSpriteSvg(sprite) }}
    />
  );
}
