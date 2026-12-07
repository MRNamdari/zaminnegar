'use client';

import { faNum } from '@/app/util';
import type { LucideIcon } from 'lucide-react';
import { useState, Activity } from 'react';

interface TabsFeatureItems {
  label: string;
  icon: LucideIcon;
  badge?: number;
}

export function TabsFeature({
  editButton,
  items,
  children,
}: {
  editButton?: React.ReactNode;
  items: TabsFeatureItems[];
  children: React.ReactNode[];
}) {
  if (items.length !== children.length) return null;
  const [selectedTabIndex, setSelectedTabsIndex] = useState<number>(items.length-1);
  return (
    <main className="bg-background p-4 rounded-xl">
      <header className="flex items-center gap-2">
        {editButton}
            {editButton && <div className="w-full"></div>}
        {items.map((it, i) => (
          <button
            key={i}
            disabled={selectedTabIndex === i}
            onClick={() => setSelectedTabsIndex(i)}
            className="group p-4 rounded-xl whitespace-nowrap flex items-center gap-3 cursor-pointer transition duration-300 bg-surface not-disabled:hover:bg-surface-hover/60 disabled:bg-action-secondary disabled:text-white "
          >{it.badge && (
                <div className="flex items-center justify-center rounded-lg px-2 py-0.5 text-[12px] font-semibold bg-surface-muted-hover/90 text-foreground group-disabled:bg-white/15 group-disabled:text-white">
                {faNum(it.badge)}
              </div>
            )}
            <span className="font-normal">{it.label}</span>
            
            <it.icon />
          </button>
        ))}
    
      </header>
      <article className="pt-4">
        {children.map((content, i) => (
          <Activity
            key={i}
            mode={selectedTabIndex === i ? 'visible' : 'hidden'}
          >
            {content}
          </Activity>
        ))}
      </article>
    </main>
  );
}
