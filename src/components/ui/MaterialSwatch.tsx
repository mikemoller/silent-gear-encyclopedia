interface MaterialSwatchProps {
  color?: string;
  size?: 'md' | 'lg';
}

export function MaterialSwatch({ color, size = 'md' }: MaterialSwatchProps) {
  return (
    <span
      className={size === 'lg' ? 'swatch swatch-lg' : 'swatch'}
      style={{ backgroundColor: color ?? 'var(--swatch-fallback)' }}
    />
  );
}
