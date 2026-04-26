import React from 'react';
import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { Property } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';

interface PropertyCardProps {
  property: Property;
  isActive: boolean;
  onClick: () => void;
  size?: 'small' | 'medium' | 'large' | 'responsive';
}

const PropertyCardGlass: React.FC<PropertyCardProps> = ({ 
  property, 
  isActive, 
  onClick,
  size = 'medium'
}) => {
  const { formatPrice } = useCurrency();
  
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
          src={property.images ? property.images[0] : 'https://picsum.photos/seed/resort/800/600'} 
          alt={property.title} 
          className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-bg/20 to-bg"></div>
      </div>

      {/* Price Badge */}
      <div className="absolute top-4 left-4 bg-accent/90 backdrop-blur-md text-white px-3 py-1.5 rounded-lg font-semibold text-sm shadow-[0_0_15px_rgba(34,197,94,0.5)]">
        {formatPrice(property.price_per_night)} <span className="text-xs font-normal opacity-80">/night</span>
      </div>

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-5 pt-12 bg-gradient-to-t from-bg via-bg/90 to-transparent">
        <div className="flex justify-between items-end">
          <div>
            <h3 className="text-xl font-semibold text-white mb-1">{property.title}</h3>
            <p className="text-muted text-sm">{property.location_text}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default PropertyCardGlass;
