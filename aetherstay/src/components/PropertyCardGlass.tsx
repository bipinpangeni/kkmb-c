import React from 'react';
import { motion } from 'motion/react';
import { Star } from 'lucide-react';

interface Property {
  id: number;
  name: string;
  price: number;
  rating: number;
  image: string;
  location: string;
}

export default function PropertyCardGlass({ 
  property, 
  isActive, 
  onClick,
  size = 'medium'
}: { 
  property: Property, 
  isActive: boolean, 
  onClick: () => void,
  size?: 'small' | 'medium' | 'large' | 'responsive'
}) {
  const dimensions = {
    small: 'w-[280px] h-[320px]',
    medium: 'w-[320px] h-[400px]',
    large: 'w-[400px] h-[480px]',
    responsive: 'w-full h-[350px] sm:h-[400px]'
  };

  return (
    <motion.div
      layoutId={`card-${property.id}`}
      className={`relative rounded-[20px] overflow-hidden cursor-pointer shrink-0 transition-colors duration-300 ${dimensions[size]} ${
        isActive ? 'border-primary/50 shadow-[0_0_30px_rgba(99,102,241,0.3)]' : 'border-white/10 hover:border-primary/30'
      } border bg-white/5 backdrop-blur-md`}
      onClick={onClick}
      whileHover={{ y: -5, rotateX: 2, rotateY: -2 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      style={{ perspective: 1000 }}
    >
      {/* Image with gradient overlay */}
      <div className="absolute inset-0 h-[75%]">
        <img 
          src={property.image} 
          alt={property.name} 
          className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-bg/20 to-bg"></div>
      </div>

      {/* Price Badge */}
      <div className="absolute top-4 left-4 bg-accent/90 backdrop-blur-md text-white px-3 py-1.5 rounded-lg font-semibold text-sm shadow-[0_0_15px_rgba(34,197,94,0.5)]">
        ${property.price} <span className="text-xs font-normal opacity-80">/night</span>
      </div>

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-5 pt-12 bg-gradient-to-t from-bg via-bg/90 to-transparent">
        <div className="flex justify-between items-end">
          <div>
            <h3 className="text-xl font-semibold text-white mb-1">{property.name}</h3>
            <p className="text-muted text-sm">{property.location}</p>
          </div>
          <div className="flex items-center space-x-1 bg-white/10 px-2 py-1 rounded-md backdrop-blur-sm">
            <Star size={14} className="text-accent fill-accent" />
            <span className="text-white text-sm font-medium">{property.rating}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
