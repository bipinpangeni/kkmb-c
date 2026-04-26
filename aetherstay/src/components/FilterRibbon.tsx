import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Coffee, Wifi, Star, MapPin } from 'lucide-react';

const filters = [
  { id: 'price', label: 'Price', icon: null },
  { id: 'luxe', label: 'Ultra-Luxe', icon: <Sparkles size={14} className="mr-1.5" /> },
  { id: 'pool', label: 'Infinity Pool', icon: null },
  { id: 'vibe', label: 'Vibe Check', icon: null },
  { id: 'top', label: 'Top Rated', icon: <Star size={14} className="mr-1.5" /> },
  { id: 'near', label: 'Near Me', icon: <MapPin size={14} className="mr-1.5" /> },
  { id: 'work', label: 'Workation', icon: <Wifi size={14} className="mr-1.5" /> },
];

export default function FilterRibbon() {
  return (
    <div className="fixed top-24 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none">
      <motion.div 
        className="flex space-x-3 overflow-x-auto hide-scrollbar max-w-full pointer-events-auto px-4 py-2"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 300, damping: 30 }}
      >
        {filters.map((filter) => (
          <button 
            key={filter.id}
            className="glass-pill px-4 py-2 text-sm whitespace-nowrap flex items-center text-text/90 hover:bg-white/20 hover:text-white transition-all duration-300 hover:shadow-[0_0_15px_rgba(255,255,255,0.1)]"
          >
            {filter.icon}
            {filter.label}
          </button>
        ))}
      </motion.div>
    </div>
  );
}
