import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MapPin, Filter, Navigation, Star, Loader2, X, SlidersHorizontal, ArrowRight, Check } from 'lucide-react';
import { Property } from '../types';
import PropertyCardGlass from './PropertyCardGlass';
import { useCurrency } from '../contexts/CurrencyContext';
import { toast } from 'sonner';

interface HotelsViewProps {
  properties: Property[];
  onOpenDetails: (prop: Property) => void;
}

// Haversine formula to calculate distance in km
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; 
  return d;
};

const deg2rad = (deg: number) => deg * (Math.PI / 180);

export default function HotelsView({ properties, onOpenDetails }: HotelsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [useNearby, setUseNearby] = useState(false);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000]);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    if (useNearby && !userLocation) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          });
          setIsLocating(false);
          toast.success("Location found!");
        },
        (err) => {
          console.error("Location error:", err);
          setUseNearby(false);
          setIsLocating(false);
          toast.error("Could not get your location. Please check permissions.");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
  }, [useNearby, userLocation]);

  const filteredProperties = useMemo(() => {
    return properties.filter(prop => {
      // Name Search
      const matchesSearch = prop.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           prop.location_text.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Distance Filter (5km)
      let matchesDistance = true;
      if (useNearby && userLocation) {
        const dist = getDistance(userLocation.lat, userLocation.lng, prop.latitude, prop.longitude);
        matchesDistance = dist <= 5;
      }

      // Price Filter
      const matchesPrice = prop.price_per_night >= priceRange[0] && prop.price_per_night <= priceRange[1];

      // Type Filter (Add optional type check if present in data, otherwise ignore)
      const matchesType = !selectedType || prop.type === selectedType;

      return matchesSearch && matchesDistance && matchesPrice && matchesType;
    });
  }, [properties, searchQuery, useNearby, userLocation, priceRange, selectedType]);

  const toggleNearby = () => {
    setUseNearby(!useNearby);
  };

  return (
    <div className="flex flex-col h-full bg-bg text-text">
      {/* Search Header */}
      <div className="p-6 pb-2 sticky top-0 z-20 bg-bg/95 backdrop-blur-md border-b border-white/5">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-white mb-1">Find Hotels</h2>
          <p className="text-muted text-sm">Discover perfect stays in your favorite places.</p>
        </div>

        <div className="flex gap-2 mb-4">
          <div className="relative flex-1 group">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-primary transition-colors" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by hotel name or location..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-3.5 text-sm md:text-base outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
            />
          </div>
          <button 
            onClick={() => setShowFilters(true)}
            className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-muted hover:text-white hover:bg-white/10 transition-all shrink-0 md:hidden"
          >
            <SlidersHorizontal size={20} />
          </button>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none flex-1">
            <button 
              onClick={toggleNearby}
              disabled={isLocating}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap border relative disabled:opacity-70 ${
                useNearby && userLocation
                ? 'bg-primary/20 border-primary text-primary shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                : useNearby && isLocating
                ? 'bg-primary/10 border-primary/50 text-white'
                : 'bg-white/5 border-white/10 text-muted hover:bg-white/10'
              }`}
            >
              {isLocating ? (
                <Loader2 size={14} className="animate-spin text-primary" />
              ) : useNearby && userLocation ? (
                <div className="relative flex items-center justify-center w-3 h-3">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-75 animate-ping"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </div>
              ) : (
                <Navigation size={14} />
              )}
              {isLocating ? 'Locating...' : 'Near Me (5km)'}
            </button>
            {['trending', 'premium'].map(type => (
              <button
                key={type}
                onClick={() => setSelectedType(selectedType === type ? null : type)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold capitalize transition-all whitespace-nowrap border ${
                  selectedType === type
                  ? 'bg-accent/20 border-accent/50 text-accent'
                  : 'bg-white/5 border-white/10 text-muted'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="hidden md:flex flex-col w-64 shrink-0 pr-2">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Max Price per night</span>
              <span className="text-xs font-bold text-primary">{formatPrice(priceRange[1])}</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="2000" 
              step="50"
              value={priceRange[1]}
              onChange={(e) => setPriceRange([0, parseInt(e.target.value)])}
              className="w-full accent-primary bg-white/10 h-1.5 rounded-full appearance-none cursor-pointer"
            />
          </div>
        </div>
      </div>

      <div className="p-6 pb-32 overflow-y-auto hide-scrollbar">
        <div className="flex justify-between items-center mb-4 text-xs font-bold text-muted uppercase tracking-wider">
          <span>{filteredProperties.length} Stays Found</span>
          {useNearby && userLocation && (
            <span className="text-primary flex items-center gap-1">
              <MapPin size={10} />
              Near You
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredProperties.map((prop, idx) => (
              <motion.div
                key={prop.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: idx * 0.03, duration: 0.3 }}
              >
                <PropertyCardGlass 
                  property={prop} 
                  isActive={false} 
                  onClick={() => onOpenDetails(prop)}
                  size="responsive"
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredProperties.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center mb-4 text-muted border border-white/5">
              <Search size={24} />
            </div>
            <h3 className="text-white font-bold mb-1">No results found</h3>
            <p className="text-muted text-sm max-w-[200px]">Try adjusting your search or filters to find what you're looking for.</p>
            <button 
              onClick={() => {
                setSearchQuery('');
                setUseNearby(false);
                setSelectedType(null);
              }}
              className="mt-6 text-primary font-bold text-sm flex items-center gap-2"
            >
              Clear all filters
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Filter Modal */}
      <AnimatePresence>
        {showFilters && (
          <motion.div 
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            className="fixed inset-0 z-[60] bg-bg/80 backdrop-blur-2xl p-6 flex flex-col pt-20"
          >
            <div className="flex justify-between items-center mb-10">
              <h2 className="text-3xl font-bold text-white">Filters</h2>
              <button 
                onClick={() => setShowFilters(false)}
                className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 space-y-10">
              <section>
                <h3 className="text-xs font-bold text-muted uppercase tracking-widest mb-6">Price Range (per night)</h3>
                <div className="px-2">
                  <input 
                    type="range" 
                    min="0" 
                    max="2000" 
                    step="50"
                    value={priceRange[1]}
                    onChange={(e) => setPriceRange([0, parseInt(e.target.value)])}
                    className="w-full accent-primary bg-white/10 h-1.5 rounded-full appearance-none mb-4"
                  />
                  <div className="flex justify-between font-mono text-sm">
                    <span className="text-muted">{formatPrice(0)}</span>
                    <span className="text-primary font-bold">{formatPrice(priceRange[1])}</span>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="text-xs font-bold text-muted uppercase tracking-widest mb-4">Property Type</h3>
                <div className="flex flex-wrap gap-2">
                  {['trending', 'premium', 'beachside', 'mountain', 'modern'].map(t => (
                    <button
                      key={t}
                      onClick={() => setSelectedType(selectedType === t ? null : t)}
                      className={`px-6 py-3 rounded-2xl text-xs font-bold capitalize transition-all border ${
                        selectedType === t
                        ? 'bg-primary border-primary text-white'
                        : 'bg-white/5 border-white/10 text-muted'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </section>
            </div>

            <button 
              onClick={() => setShowFilters(false)}
              className="w-full py-4 rounded-3xl bg-primary text-white font-bold shadow-[0_0_30px_rgba(99,102,241,0.5)] active:scale-95 transition-all mt-auto"
            >
              Apply Filters
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
