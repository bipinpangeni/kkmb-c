import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import PropertyCardGlass from './PropertyCardGlass';

interface Property {
  id: number;
  name: string;
  price: number;
  rating: number;
  image: string;
  location: string;
}

export default function HorizontalScrollSection({ 
  title, 
  properties, 
  activeId, 
  setActiveId,
  size = 'medium'
}: { 
  title: string, 
  properties: Property[], 
  activeId: number | null, 
  setActiveId: (id: number | null) => void,
  size?: 'small' | 'medium' | 'large'
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="mb-8">
      <h2 className="text-2xl font-semibold text-white mb-4 px-6 tracking-tight">{title}</h2>
      
      <div 
        ref={scrollRef}
        className="flex space-x-6 overflow-x-auto hide-scrollbar px-6 pb-8 snap-x snap-mandatory"
        style={{ scrollPaddingLeft: '1.5rem' }}
      >
        {properties.map((prop) => (
          <div key={prop.id} className="snap-start">
            <PropertyCardGlass 
              property={prop} 
              isActive={activeId === prop.id} 
              onClick={() => setActiveId(prop.id)}
              size={size}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
