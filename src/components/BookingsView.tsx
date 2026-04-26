import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, MapPin, Clock, ChevronRight, X, Loader2, BookOpen } from 'lucide-react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, orderBy, doc, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { useCurrency } from '../contexts/CurrencyContext';

export default function BookingsView({ user }: { user: any }) {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [bookingToCancel, setBookingToCancel] = useState<any | null>(null);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'bookings'),
      where('guestId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const isCancelable = (booking: any) => {
    if (booking.status !== 'pending' && booking.status !== 'confirmed') return false;
    // Check if check-in date is in the future
    const checkInDate = new Date(booking.checkIn);
    const today = new Date();
    // Reset time for today to just compare dates accurately
    today.setHours(0, 0, 0, 0);
    return checkInDate >= today;
  };

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    
    try {
      setCancellingId(bookingToCancel.id);
      await updateDoc(doc(db, 'bookings', bookingToCancel.id), {
        status: 'cancelled'
      });
      toast.success("Booking cancelled successfully.");
    } catch (error) {
      console.error("Error cancelling booking", error);
      toast.error("Failed to cancel the booking. Please try again.");
    } finally {
      setCancellingId(null);
      setBookingToCancel(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-bg text-muted">
        <Loader2 className="animate-spin mb-4" size={32} />
        <p>Loading your trips...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-bg p-8 text-center">
        <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center mb-6 text-primary">
          <BookOpen size={40} />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">My Bookings</h2>
        <p className="text-muted mb-8 max-w-xs">Log in to view and manage your property bookings and upcoming trips.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-bg p-6 pb-32 overflow-y-auto">
      <div className="max-w-2xl mx-auto w-full">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-2">My Bookings</h2>
          <p className="text-muted text-sm">Review your upcoming and past adventures.</p>
        </div>

        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {bookings.length > 0 ? (
              bookings.map((booking, idx) => (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="glass-panel overflow-hidden group cursor-pointer"
                >
                  <div className="flex items-center p-4">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 border border-white/10 group-hover:border-primary/50 transition-colors">
                      <img 
                        src={booking.propertyImage || "https://picsum.photos/seed/booking/400/400"} 
                        alt={booking.propertyName} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="ml-4 flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <h3 className="text-white font-bold truncate pr-2">{booking.propertyName}</h3>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                          booking.status === 'confirmed' ? 'bg-green-500/10 text-green-400' :
                          booking.status === 'pending' ? 'bg-amber-500/10 text-amber-400' :
                          'bg-red-500/10 text-red-400'
                        }`}>
                          {booking.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted">
                        <div className="flex items-center gap-1">
                          <Calendar size={12} className="text-primary" />
                          <span>{new Date(booking.checkIn).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                        </div>
                        <div className="w-1 h-1 rounded-full bg-white/10" />
                        <div className="flex items-center gap-1">
                          <Clock size={12} className="text-primary" />
                          <span>{booking.guests} Guests</span>
                        </div>
                      </div>
                      <div className="mt-2 flex justify-between items-end">
                        <div className="text-xs font-bold text-white">
                          {formatPrice(booking.price)} Total
                        </div>
                        
                        {isCancelable(booking) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setBookingToCancel(booking);
                            }}
                            disabled={cancellingId === booking.id}
                            className={`text-xs px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors ${cancellingId === booking.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            Cancel Booking
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="ml-2 text-muted group-hover:text-primary transition-colors">
                      <ChevronRight size={20} />
                    </div>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 text-muted">
                  <BookOpen size={24} />
                </div>
                <p className="text-muted">No bookings found yet.</p>
                <button className="mt-4 text-primary font-bold text-sm">Start exploring</button>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Cancellation Confirmation Modal */}
      <AnimatePresence>
        {bookingToCancel && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[#0A0F1C] border border-white/10 rounded-3xl w-full max-w-sm p-6 flex flex-col items-center text-center shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
              <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center text-red-400 mb-4">
                <X size={32} />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Cancel Booking?</h2>
              <p className="text-muted text-sm mb-8">
                Are you sure you want to cancel your stay at <strong>{bookingToCancel.propertyName}</strong>? This action cannot be undone.
              </p>
              
              <div className="flex space-x-3 w-full">
                <button 
                  onClick={() => setBookingToCancel(null)}
                  disabled={cancellingId !== null}
                  className="flex-1 py-3 rounded-xl font-semibold text-white bg-white/5 border border-white/10 hover:bg-white/10 transition-colors disabled:opacity-50"
                >
                  Keep It
                </button>
                <button 
                  onClick={handleConfirmCancel}
                  disabled={cancellingId !== null}
                  className="flex-1 py-3 rounded-xl font-semibold text-white bg-red-500 hover:bg-red-600 shadow-[0_0_15px_rgba(239,68,68,0.3)] transition-all disabled:opacity-50"
                >
                  {cancellingId ? 'Cancelling...' : 'Yes, Cancel'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
