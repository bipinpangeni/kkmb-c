import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Star, MapPin, Wifi, Coffee, Wind, Droplets, ChevronRight, Check, Dumbbell, Car, Utensils } from 'lucide-react';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface Property {
  id: string;
  name: string;
  price: number;
  rating: number;
  image: string;
  location: string;
  description?: string;
  guests?: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities?: string[];
  hostId?: string;
}

export default function PropertyDetails({ 
  property, 
  onClose 
}: { 
  property: Property, 
  onClose: () => void 
}) {
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirmBooking = async () => {
    if (!auth.currentUser) {
      alert("Please log in to book a property.");
      return;
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'bookings'), {
        propertyId: property.id,
        propertyName: property.name,
        propertyImage: property.image,
        hostId: property.hostId || 'unknown',
        guestId: auth.currentUser.uid,
        guestName: auth.currentUser.displayName || auth.currentUser.email,
        price: property.price,
        status: 'confirmed',
        createdAt: serverTimestamp(),
        checkIn: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        checkOut: new Date(Date.now() + 86400000 * 3).toISOString(), // +3 days
        guests: 1
      });
      
      setIsConfirmed(true);
      setTimeout(() => {
        setShowConfirmModal(false);
        setIsConfirmed(false);
        onClose();
      }, 2000);
    } catch (error) {
      console.error("Error booking property:", error);
      alert("Failed to book property. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderAmenityIcon = (amenity: string) => {
    switch(amenity.toLowerCase()) {
      case 'wifi': return <Wifi size={24} />;
      case 'pool': return <Droplets size={24} />;
      case 'kitchen': return <Utensils size={24} />;
      case 'ac': return <Wind size={24} />;
      case 'parking': return <Car size={24} />;
      case 'gym': return <Dumbbell size={24} />;
      default: return <Star size={24} />;
    }
  };

  return (
    <motion.div 
      className="fixed inset-0 z-[100] bg-bg overflow-y-auto"
      initial={{ opacity: 0, y: 100 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 100 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
    >
      {/* Close Button */}
      <button 
        onClick={onClose}
        className="fixed top-6 right-6 z-[110] w-12 h-12 rounded-full glass-panel flex items-center justify-center text-white hover:bg-white/10 transition-colors"
      >
        <X size={24} />
      </button>

      {/* Hero Image */}
      <div className="relative w-full h-[60vh]">
        <img 
          src={property.image} 
          alt={property.name} 
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent"></div>
        
        <div className="absolute bottom-0 left-0 right-0 p-12 max-w-7xl mx-auto">
          <div className="flex items-center space-x-2 mb-4">
            <div className="glass-pill px-3 py-1 flex items-center space-x-1">
              <Star size={14} className="text-accent fill-accent" />
              <span className="text-white text-sm font-medium">{property.rating}</span>
            </div>
            <div className="glass-pill px-3 py-1 flex items-center space-x-1">
              <MapPin size={14} className="text-white/80" />
              <span className="text-white text-sm font-medium">{property.location}</span>
            </div>
          </div>
          <h1 className="text-6xl font-bold text-white tracking-tight mb-2">{property.name}</h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-16">
        
        {/* Left Column - Details */}
        <div className="lg:col-span-2 space-y-12">
          <section>
            <h2 className="text-2xl font-semibold text-white mb-4">About this space</h2>
            <div className="flex space-x-6 mb-6 text-muted font-medium">
              <span>{property.guests || 2} guests</span>
              <span>•</span>
              <span>{property.bedrooms || 1} bedrooms</span>
              <span>•</span>
              <span>{property.bathrooms || 1} baths</span>
            </div>
            <p className="text-muted leading-relaxed text-lg whitespace-pre-line">
              {property.description || `Experience unparalleled luxury in this stunning property. Featuring panoramic views, state-of-the-art amenities, and bespoke design elements. Perfect for those seeking an elevated stay in the heart of the city. The space is designed with a focus on minimalism and natural light, creating a serene atmosphere that contrasts with the bustling city outside.`}
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-white mb-6">Amenities</h2>
            <div className="grid grid-cols-2 gap-6">
              {property.amenities && property.amenities.length > 0 ? (
                property.amenities.map((amenity, i) => (
                  <div key={i} className="flex items-center space-x-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div className="text-primary">{renderAmenityIcon(amenity)}</div>
                    <span className="text-white/90 font-medium">{amenity}</span>
                  </div>
                ))
              ) : (
                [
                  { icon: <Wifi size={24} />, label: 'Ultra-fast WiFi' },
                  { icon: <Coffee size={24} />, label: 'Espresso Machine' },
                  { icon: <Wind size={24} />, label: 'Climate Control' },
                  { icon: <Droplets size={24} />, label: 'Infinity Pool' },
                ].map((amenity, i) => (
                  <div key={i} className="flex items-center space-x-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div className="text-primary">{amenity.icon}</div>
                    <span className="text-white/90 font-medium">{amenity.label}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Column - Booking Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-12 glass-panel rounded-[32px] p-8">
            <div className="flex items-baseline space-x-2 mb-8">
              <span className="text-4xl font-bold text-white">${property.price}</span>
              <span className="text-muted">/ night</span>
            </div>

            <div className="space-y-4 mb-8">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/5 border border-white/10 rounded-xl p-4 cursor-pointer hover:bg-white/10 transition-colors">
                  <div className="text-xs text-muted uppercase tracking-wider mb-1">Check-in</div>
                  <div className="text-white font-medium">Add date</div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-4 cursor-pointer hover:bg-white/10 transition-colors">
                  <div className="text-xs text-muted uppercase tracking-wider mb-1">Check-out</div>
                  <div className="text-white font-medium">Add date</div>
                </div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 cursor-pointer hover:bg-white/10 transition-colors flex justify-between items-center">
                <div>
                  <div className="text-xs text-muted uppercase tracking-wider mb-1">Guests</div>
                  <div className="text-white font-medium">1 guest</div>
                </div>
                <ChevronRight size={20} className="text-muted" />
              </div>
            </div>

            <button 
              onClick={() => setShowConfirmModal(true)}
              className="w-full py-4 rounded-xl font-semibold text-white text-lg bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-[0_0_20px_rgba(99,102,241,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Reserve
            </button>
            
            <p className="text-center text-muted text-sm mt-4">You won't be charged yet</p>
          </div>
        </div>

      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirmModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-panel rounded-3xl w-full max-w-md p-8 flex flex-col items-center text-center shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
              {!isConfirmed ? (
                <>
                  <h2 className="text-2xl font-bold text-white mb-4">Confirm Reservation</h2>
                  <p className="text-muted mb-8">
                    Are you sure you want to book <strong>{property.name}</strong> for ${property.price} per night?
                  </p>
                  <div className="flex space-x-4 w-full">
                    <button 
                      onClick={() => setShowConfirmModal(false)}
                      className="flex-1 py-3 rounded-xl font-semibold text-white bg-white/10 hover:bg-white/20 transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleConfirmBooking}
                      disabled={isSubmitting}
                      className="flex-1 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-[0_0_20px_rgba(99,102,241,0.4)] transition-all disabled:opacity-50"
                    >
                      {isSubmitting ? 'Confirming...' : 'Confirm'}
                    </button>
                  </div>
                </>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center text-accent mb-4">
                    <Check size={32} />
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-2">Booking Confirmed!</h2>
                  <p className="text-muted">Your stay at {property.name} has been booked.</p>
                </motion.div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
