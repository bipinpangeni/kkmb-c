import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Star, MapPin, Wifi, Coffee, Wind, Droplets, ChevronRight, ChevronLeft, Check, Dumbbell, Car, Utensils, User, Send, CreditCard } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, getDoc, doc, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { Property, Review } from '../types';
import { toast } from 'sonner';
import { getFriendlyErrorMessage } from '../lib/error-handler';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import { useCurrency } from '../contexts/CurrencyContext';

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
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const { user } = useAuth();
  const [error, setError] = useState('');
  const [guestInfo, setGuestInfo] = useState({
    name: user?.displayName || '',
    email: user?.email || '',
    phone: ''
  });
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'esewa' | 'paypal'>('card');
  const [selectedRoom, setSelectedRoom] = useState<any>(null);
  const { formatPrice } = useCurrency();
  
  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);

  const renderMedia = (src: string, isHero: boolean = false) => {
    if (!src) return <img src="https://picsum.photos/seed/lux/1600/900" alt="Placeholder" className="w-full h-full object-cover" />;
    
    // Check if the source is a video file or base64 video string
    const isVideo = src.startsWith('data:video') || src.match(/\.(mp4|webm|ogg)$/i);
    
    if (isVideo) {
      return (
        <video 
          src={src} 
          autoPlay={isHero} 
          controls={!isHero}
          muted={isHero}
          loop={isHero}
          playsInline 
          className="w-full h-full object-cover"
        />
      );
    }
    
    return (
      <img 
        src={src} 
        alt={property.title} 
        className="w-full h-full object-cover"
        referrerPolicy="no-referrer"
      />
    );
  };

  const nextMedia = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (property.images && property.images.length > 0) {
      setCurrentMediaIndex((prev) => (prev + 1) % property.images!.length);
    }
  };

  const prevMedia = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (property.images && property.images.length > 0) {
      setCurrentMediaIndex((prev) => (prev - 1 + property.images!.length) % property.images!.length);
    }
  };

  useEffect(() => {
    if (user) {
      setGuestInfo(prev => ({
        ...prev,
        name: prev.name || user.displayName || '',
        email: prev.email || user.email || ''
      }));
    }
  }, [user]);

  useEffect(() => {
    const q = query(
      collection(db, 'reviews'), 
      where('propertyId', '==', property.id),
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedReviews = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Review));
      // Sort in memory as composite index is required for orderBy + where
      fetchedReviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setReviews(fetchedReviews);
    });
    return () => unsubscribe();
  }, [property.id]);

  // Mock static rooms for demo if properties don't have them
  const availableRooms = property.rooms || [
    { id: '1', name: 'Deluxe Suite', price_per_night: property.price_per_night, capacity: 2, description: 'Ocean view with a king-size bed and private balcony.' },
    { id: '2', name: 'Family Room', price_per_night: property.price_per_night + 100, capacity: 4, description: 'Spacious room perfect for a family of four, featuring two queen beds.' },
    { id: '3', name: 'Presidential Penthouse', price_per_night: property.price_per_night * 3, capacity: 6, description: 'Ultimate luxury covering the top floor with private pool access.' }
  ];

  const handleReserveClick = () => {
    if (!selectedRoom && availableRooms.length > 0) {
      toast.error("Please select a room type before reserving.");
      return;
    }
    if (!checkIn || !checkOut) {
      toast.error("Please select check-in and check-out dates.");
      return;
    }
    
    // Check if check-out is after check-in
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    if (end <= start) {
      toast.error("Check-out date must be after check-in date.");
      return;
    }
    
    setShowConfirmModal(true);
  };

  const getNumberOfNights = () => {
    if (!checkIn || !checkOut) return 1;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    return diffDays > 0 ? diffDays : 1;
  };

  const handleConfirmBooking = async () => {
    if (!user) {
      toast.error("Please log in to book a property.");
      return;
    }

    if (!checkIn || !checkOut) {
      toast.error("Please select check-in and check-out dates.");
      return;
    }

    if (!guestInfo.phone) {
      toast.error("Please provide a contact number.");
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      const roomToBook = selectedRoom || availableRooms[0];
      const selectedPrice = roomToBook.price_per_night;
      const numberOfNights = getNumberOfNights();
      const totalPrice = selectedPrice * numberOfNights;
      
      await addDoc(collection(db, 'bookings'), {
        propertyId: property.id,
        propertyName: `${property.title} - ${roomToBook.name}`,
        propertyImage: property.images ? property.images[0] : null,
        propertyLocation: property.location_text,
        hostId: property.owner_id,
        guestId: user.uid,
        guestName: guestInfo.name,
        guestEmail: guestInfo.email,
        guestPhone: guestInfo.phone,
        checkIn: checkIn,
        checkOut: checkOut,
        price: totalPrice,
        status: 'confirmed',
        createdAt: new Date().toISOString()
      });

      // Fetch host email for notification
      let hostEmail = '';
      try {
        const hostDoc = await getDoc(doc(db, 'users', property.owner_id));
        if (hostDoc.exists()) {
          hostEmail = hostDoc.data().email || '';
        }
      } catch (err) {
        console.warn('Could not fetch host email', err);
      }

      // Send Confirmation Email via Backend API
      try {
        await fetch('/api/send-confirmation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: guestInfo.email,
            hostEmail: hostEmail,
            guestName: guestInfo.name,
            propertyName: property.title,
            checkIn: checkIn,
            checkOut: checkOut
          })
        });
        toast.success('Booking confirmed! Email sent.');
      } catch (emailErr) {
        console.warn("Booking saved, but failed to send confirmation email:", emailErr);
        toast.success('Booking confirmed! (Email failed)');
      }
      
      setIsConfirmed(true);
      setTimeout(() => {
        setShowConfirmModal(false);
        setIsConfirmed(false);
        onClose();
      }, 2000);
    } catch (err: any) {
      console.error("Error booking property:", err);
      const friendlyMsg = getFriendlyErrorMessage(err);
      setError(friendlyMsg);
      toast.error(friendlyMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please log in to submit a review.");
      return;
    }
    if (!newReviewComment.trim()) {
      toast.error("Review comment cannot be empty.");
      return;
    }

    setIsSubmittingReview(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        propertyId: property.id,
        userId: user.uid,
        userName: user.displayName || 'Guest',
        rating: newReviewRating,
        comment: newReviewComment.trim(),
        createdAt: new Date().toISOString()
      });
      setNewReviewComment('');
      setNewReviewRating(5);
      toast.success("Review submitted!");
    } catch (err: any) {
      console.error("Failed to submit review:", err);
      toast.error(err.message || "Failed to submit review");
    } finally {
      setIsSubmittingReview(false);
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

      {/* Hero Image / Carousel */}
      <div className="relative w-full h-[60vh] group">
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentMediaIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full h-full absolute inset-0"
          >
            {renderMedia(property.images && property.images.length > 0 ? property.images[currentMediaIndex] : 'https://picsum.photos/seed/lux/1600/900', true)}
          </motion.div>
        </AnimatePresence>

        {property.images && property.images.length > 1 && (
          <>
            <button 
              onClick={prevMedia}
              className="absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full glass-panel flex items-center justify-center text-white hover:bg-white/20 transition-all opacity-0 group-hover:opacity-100 z-10"
            >
              <ChevronLeft size={24} />
            </button>
            <button 
              onClick={nextMedia}
              className="absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full glass-panel flex items-center justify-center text-white hover:bg-white/20 transition-all opacity-0 group-hover:opacity-100 z-10"
            >
              <ChevronRight size={24} />
            </button>
            
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex space-x-2 z-10">
              {property.images.map((_, idx) => (
                <button
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentMediaIndex(idx);
                  }}
                  className={`h-2 rounded-full transition-all ${idx === currentMediaIndex ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'}`}
                />
              ))}
            </div>
          </>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent pointer-events-none"></div>
        
        <div className="absolute bottom-0 left-0 right-0 p-12 max-w-7xl mx-auto pointer-events-none">
          <div className="flex items-center space-x-2 mb-4 pointer-events-auto">
            <div className="glass-pill px-3 py-1 flex items-center space-x-1">
              <Star size={14} className="text-accent fill-accent" />
              <span className="text-white text-sm font-medium">4.9</span>
            </div>
            <div className="glass-pill px-3 py-1 flex items-center space-x-1">
              <MapPin size={14} className="text-white/80" />
              <span className="text-white text-sm font-medium">{property.location_text}</span>
            </div>
          </div>
          <h1 className="text-3xl sm:text-6xl font-bold text-white tracking-tight mb-2">{property.title}</h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-16">
        
        {/* Left Column - Details */}
        <div className="lg:col-span-2 space-y-12">
          <section>
            <h2 className="text-2xl font-semibold text-white mb-4">About this space</h2>
            <div className="flex space-x-6 mb-6 text-muted font-medium">
              <span>2 guests</span>
              <span>•</span>
              <span>1 bedrooms</span>
              <span>•</span>
              <span>1 baths</span>
            </div>
            <p className="text-muted leading-relaxed text-lg whitespace-pre-line">
              {property.description || `Experience unparalleled luxury in this stunning property. Featuring panoramic views, state-of-the-art amenities, and bespoke design elements. Perfect for those seeking an elevated stay.`}
            </p>
          </section>

          {/* Rooms Section */}
          <section>
            <h2 className="text-2xl font-semibold text-white mb-6">Available Options</h2>
            <div className="space-y-4">
              {availableRooms.map((room) => (
                <div 
                  key={room.id}
                  onClick={() => setSelectedRoom(room)}
                  className={`p-6 rounded-2xl border-2 transition-all cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center ${
                    selectedRoom?.id === room.id 
                      ? 'border-primary bg-primary/10' 
                      : 'border-white/10 bg-white/5 hover:border-white/30'
                  }`}
                >
                  <div className="mb-4 sm:mb-0">
                    <h3 className="text-xl font-bold text-white tracking-tight">{room.name}</h3>
                    <p className="text-sm text-muted mt-1 max-w-sm">{room.description}</p>
                    <div className="flex items-center space-x-4 mt-3 text-xs font-semibold text-white/70">
                      <span className="flex items-center"><User size={14} className="mr-1" /> {room.capacity} Guests</span>
                    </div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-2xl font-bold text-white">{formatPrice(room.price_per_night)}</div>
                    <div className="text-xs text-muted font-medium mb-3">/ night</div>
                    <button 
                      className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
                        selectedRoom?.id === room.id 
                          ? 'bg-primary text-white shadow-[0_0_15px_rgba(99,102,241,0.5)]' 
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {selectedRoom?.id === room.id ? 'Selected' : 'Select'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Reviews Section */}
          <section>
            <div className="flex items-center space-x-2 mb-6">
              <Star size={24} className="text-accent fill-accent" />
              <h2 className="text-2xl font-semibold text-white">
                {reviews.length > 0 
                  ? `${(reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length).toFixed(1)} · ${reviews.length} Reviews`
                  : 'No reviews yet'}
              </h2>
            </div>
            
            {user && (
              <form onSubmit={handleSubmitReview} className="bg-white/5 rounded-2xl p-6 border border-white/10 mb-8">
                <h3 className="text-lg font-semibold text-white mb-4">Write a Review</h3>
                <div className="flex items-center space-x-2 mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewReviewRating(star)}
                      className="focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star 
                        size={24} 
                        className={star <= newReviewRating ? "text-accent fill-accent" : "text-white/20"} 
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={newReviewComment}
                  onChange={(e) => setNewReviewComment(e.target.value)}
                  placeholder="Share your experience..."
                  className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors resize-none mb-4"
                  rows={3}
                  required
                />
                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="px-6 py-2 rounded-xl text-sm font-bold bg-primary text-white hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center space-x-2"
                >
                  <Send size={16} />
                  <span>{isSubmittingReview ? "Submitting..." : "Submit Review"}</span>
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white/5 rounded-2xl p-6 border border-white/5">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                        {rev.userName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-white">{rev.userName}</div>
                        <div className="text-xs text-muted">{new Date(rev.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Star size={14} className="text-accent fill-accent" />
                      <span className="text-white text-sm">{rev.rating}</span>
                    </div>
                  </div>
                  <p className="text-white/80 text-sm leading-relaxed whitespace-pre-wrap">{rev.comment}</p>
                </div>
              ))}
              {reviews.length === 0 && (
                <div className="col-span-full py-8 text-center text-muted italic bg-white/5 rounded-2xl border border-white/5">
                  Be the first to review this property.
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-white mb-6">Location</h2>
            <p className="text-muted mb-4">{property.location_text}</p>
            <div className="w-full h-[300px] rounded-3xl overflow-hidden glass-panel relative z-0">
               <MapContainer 
                  center={[property.latitude, property.longitude]} 
                  zoom={14} 
                  zoomControl={false}
                  className="w-full h-full"
                >
                  <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                  />
                  <Marker 
                    position={[property.latitude, property.longitude]}
                    icon={L.divIcon({
                      html: `<div class="w-8 h-8 rounded-full bg-primary text-white shadow-[0_0_20px_rgba(99,102,241,0.8)] flex items-center justify-center"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg></div>`,
                      className: 'custom-leaflet-icon',
                      iconSize: [32, 32],
                      iconAnchor: [16, 16],
                    })}
                  />
                </MapContainer>
            </div>
          </section>
        </div>

        {/* Right Column - Booking Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-12 glass-panel rounded-[32px] p-8">
            <div className="flex items-baseline space-x-2 mb-8">
              <span className="text-4xl font-bold text-white">{formatPrice(selectedRoom ? selectedRoom.price_per_night : (property.price_per_night || 0))}</span>
              <span className="text-muted">/ night</span>
            </div>
            
            {selectedRoom && (
              <div className="mb-6 pb-6 border-b border-white/10">
                <div className="text-sm font-semibold text-primary mb-1">Selected Room</div>
                <div className="text-white font-bold">{selectedRoom.name}</div>
                <div className="text-xs text-muted mt-1 max-lines-2">{selectedRoom.description}</div>
              </div>
            )}

            <div className="space-y-4 mb-8">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <label className="text-xs text-muted uppercase tracking-wider mb-1 block">Check-in</label>
                  <input 
                    type="date" 
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="bg-transparent text-white font-medium outline-none w-full"
                  />
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <label className="text-xs text-muted uppercase tracking-wider mb-1 block">Check-out</label>
                  <input 
                    type="date" 
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="bg-transparent text-white font-medium outline-none w-full"
                  />
                </div>
              </div>
            </div>

            <button 
              onClick={handleReserveClick}
              className="w-full py-4 rounded-xl font-semibold text-white text-lg bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-[0_0_20px_rgba(99,102,241,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Reserve Now
            </button>
            
            <p className="text-center text-muted text-sm mt-4">Safe & secure booking system</p>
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
                  <h2 className="text-2xl font-bold text-white mb-2">Final Step</h2>
                  <p className="text-muted text-sm mb-6">
                    Confirm your reservation for <strong>{property.title}</strong> from {checkIn} to {checkOut}.
                    <br />
                    Total for {getNumberOfNights()} night(s): <strong className="text-white">{formatPrice((selectedRoom ? selectedRoom.price_per_night : property.price_per_night) * getNumberOfNights())}</strong>
                  </p>

                  <div className="space-y-4 mb-6 w-full text-left">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted uppercase">Full Name</label>
                      <input 
                        type="text" 
                        value={guestInfo.name}
                        onChange={(e) => setGuestInfo({ ...guestInfo, name: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted uppercase">Email Address</label>
                      <input 
                        type="email" 
                        value={guestInfo.email}
                        onChange={(e) => setGuestInfo({ ...guestInfo, email: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted uppercase">Contact Number</label>
                      <input 
                        type="tel" 
                        placeholder="+1 (555) 000-0000"
                        value={guestInfo.phone}
                        onChange={(e) => setGuestInfo({ ...guestInfo, phone: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors"
                      />
                    </div>
                  </div>

                  <div className="w-full text-left mb-6">
                    <label className="text-xs font-semibold text-muted uppercase mb-2 block">Payment Method</label>
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <button 
                        type="button"
                        onClick={() => setPaymentMethod('card')}
                        className={`py-2 px-3 rounded-xl border flex flex-col items-center justify-center transition-all ${paymentMethod === 'card' ? 'bg-primary/20 border-primary text-white' : 'bg-white/5 border-white/10 text-muted hover:bg-white/10'}`}
                      >
                        <CreditCard size={18} className="mb-1" />
                        <span className="text-[10px] font-bold">Card</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => setPaymentMethod('esewa')}
                        className={`py-2 px-3 rounded-xl border flex flex-col items-center justify-center transition-all ${paymentMethod === 'esewa' ? 'bg-[#60bb46]/20 border-[#60bb46] text-white' : 'bg-white/5 border-white/10 text-muted hover:bg-white/10'}`}
                      >
                        <div className="w-5 h-5 flex items-center justify-center mb-1 font-extrabold text-[#60bb46] bg-white rounded-full text-xs">e</div>
                        <span className="text-[10px] font-bold">eSewa</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => setPaymentMethod('paypal')}
                        className={`py-2 px-3 rounded-xl border flex flex-col items-center justify-center transition-all ${paymentMethod === 'paypal' ? 'bg-[#003087]/40 border-[#0079C1] text-white' : 'bg-white/5 border-white/10 text-muted hover:bg-white/10'}`}
                      >
                        <div className="w-5 h-5 flex items-center justify-center mb-1 font-extrabold text-[#0079C1] text-md italic">P</div>
                        <span className="text-[10px] font-bold">PayPal</span>
                      </button>
                    </div>

                    {paymentMethod === 'card' && (
                      <div className="relative">
                        <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                        <input type="text" placeholder="Card Number (0000 0000 0000 0000)" className="w-full bg-black/20 border border-white/10 rounded-xl pl-9 pr-4 py-3 text-sm text-white outline-none focus:border-primary" />
                      </div>
                    )}
                    {paymentMethod === 'esewa' && (
                      <input type="text" placeholder="eSewa ID / Mobile Number" className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#60bb46]" />
                    )}
                    {paymentMethod === 'paypal' && (
                      <input type="email" placeholder="PayPal Email" className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#0079C1]" />
                    )}
                  </div>
                  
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
                      {isSubmitting ? 'Confirming...' : 'Confirm Booking'}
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
                  <p className="text-muted">Your stay at {property.title} has been successfully secured.</p>
                </motion.div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
