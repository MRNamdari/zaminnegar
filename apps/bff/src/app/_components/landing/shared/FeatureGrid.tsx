import type { FC } from 'react';
import FeatureCard, { type FeatureCardData } from './FeatureCard';

interface FeatureGridProps {
  items: FeatureCardData[];
  columns?: 2 | 3 | 4;
  variant?: 'raised' | 'flat';
}

const columnClasses = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
} as const;

const FeatureGrid: FC<FeatureGridProps> = ({
  items,
  columns = 3,
  variant = 'raised',
}) => (
  <div className={`grid gap-7 ${columnClasses[columns]}`}>
    {items.map((item) => (
      <FeatureCard key={item.title} flat={variant === 'flat'} {...item} />
    ))}
  </div>
);

export default FeatureGrid;
