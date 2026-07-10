"use client";

import { usePathname } from 'next/navigation';
import Grainient from './Grainient';

export default function BackgroundManager() {
  return (
    <div className="fixed inset-0 -z-10 bg-[var(--color-surface-dim)]">
      <Grainient
        color1="#d8c5a2" 
        color2="#e3d9c6"
        color3="#d3c4ba"
        grainAmount={0.08}
      />
    </div>
  );
}
