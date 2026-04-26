import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, BarChart2, Calendar, Settings, Bell, ChevronRight, X, Plus, Trash2, Loader2 } from 'lucide-react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { useCurrency } from '../contexts/CurrencyContext';
import PropertyListingForm from './PropertyListingForm';
import { toast } from 'sonner';

export default function HostDashboard({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [isListingOpen, setIsListingOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(user?.role === 'guest' ? 'My Bookings' : 'Overview');
  const [bookings, setBookings] = useState<any[]>([]);
  const [hostProperties, setHostProperties] = useState<any[]>([]);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { formatPrice } = useCurrency();

  const isHost = user?.role === 'host' || user?.role === 'admin';

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    let unsubProperties = () => {};
    let unsubBookings = () => {};

    if (isHost && activeTab === 'Overview') {
      const q = query(collection(db, 'properties'), where('owner_id', '==', user.uid));
      unsubProperties = onSnapshot(q, (snapshot) => {
        setHostProperties(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      });
    }

    const bookingsQuery = isHost 
      ? query(collection(db, 'bookings'), where('hostId', '==', user.uid))
      : query(collection(db, 'bookings'), where('guestId', '==', user.uid));

    unsubBookings = onSnapshot(bookingsQuery, (snapshot) => {
      setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => {
      unsubProperties();
      unsubBookings();
    };
  }, [activeTab, user]);

  const handleDeleteProperty = async (propertyId: string) => {
    try {
      setIsUpdating(propertyId);
      await deleteDoc(doc(db, 'properties', propertyId));
      toast.success("Property deleted successfully.");
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setIsUpdating(null);
    }
  };

  const handleToggleAvailability = async (propertyId: string, currentStatus: string) => {
    try {
      setIsUpdating(propertyId);
      const newStatus = currentStatus === 'approved' ? 'pending' : 'approved';
      await updateDoc(doc(db, 'properties', propertyId), { status: newStatus });
    } catch (err) {
      alert("Update failed");
    } finally {
      setIsUpdating(null);
    }
  };

  return (
    <motion.div 
      className="fixed inset-0 z-[200] bg-[#0A0F1C] text-text flex flex-col md:flex-row"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
    >
      {/* Sidebar (Desktop) */}
      <div className="hidden md:flex w-64 bg-white/5 border-r border-white/10 flex-col py-8 shrink-0">
        <div className="flex items-center px-6 mb-12 w-full">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center shrink-0">
            <span className="font-bold text-white uppercase">{user?.role?.charAt(0)}</span>
          </div>
          <span className="ml-4 font-bold text-xl text-white whitespace-nowrap">
            {isHost ? 'Host Center' : 'Guest Center'}
          </span>
        </div>

        <nav className="flex-1 w-full space-y-2 px-4">
          {(isHost ? [
            { icon: <Home size={20} />, label: 'Overview' },
            { icon: <Calendar size={20} />, label: 'Bookings' },
            { icon: <BarChart2 size={20} />, label: 'Analytics' },
            { icon: <Settings size={20} />, label: 'Settings' },
          ] : [
            { icon: <Calendar size={20} />, label: 'My Bookings' },
            { icon: <Settings size={20} />, label: 'Settings' },
          ]).map((item, i) => (
            <button 
              key={i} 
              onClick={() => setActiveTab(item.label as any)}
              className={`w-full flex items-center px-4 py-3 rounded-xl cursor-pointer transition-colors ${activeTab === item.label ? 'bg-primary text-white' : 'text-muted hover:bg-white/5 hover:text-white'}`}
            >
              {item.icon}
              <span className="ml-4 font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="px-4 w-full">
          <button 
            onClick={onClose}
            className="w-full flex items-center px-4 py-3 rounded-xl text-muted hover:bg-white/5 hover:text-white transition-colors"
          >
            <ChevronRight size={20} className="rotate-180" />
            <span className="ml-4 font-medium">Exit Hub</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-10">
        <div className="flex justify-between items-center mb-10">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Hello, {user?.name}
            </h1>
            <p className="text-muted">Real-time system active. Managing production assets.</p>
          </div>
          <div className="flex items-center space-x-4">
            {isHost && (
              <button 
                onClick={() => setIsListingOpen(true)}
                className="px-6 py-2.5 rounded-xl bg-primary text-white hover:bg-primary/90 transition-all font-semibold shadow-[0_0_20px_rgba(99,102,241,0.4)]"
              >
                List New Property
              </button>
            )}
            <button className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors relative">
              <Bell size={20} />
              <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-accent"></div>
            </button>
          </div>
        </div>

        {loading ? (
             <div className="h-64 flex items-center justify-center">
               <Loader2 className="animate-spin text-primary" size={32} />
             </div>
        ) : (
          <div className="space-y-12">
            {activeTab === 'Overview' && isHost && (
              <section>
                <h2 className="text-xl font-bold text-white mb-6">Internal Property Registry</h2>
                <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
                  <table className="w-full text-left">
                    <thead className="bg-white/5 border-b border-white/10">
                      <tr>
                        <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Asset</th>
                        <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Rate</th>
                        <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">System Status</th>
                        <th className="px-6 py-4 text-xs font-semibold text-muted uppercase text-right">Control</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {hostProperties.length > 0 ? hostProperties.map((prop) => (
                        <tr key={prop.id} className="hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-4">
                               <img src={prop.images && prop.images[0] ? prop.images[0] : ''} className="w-12 h-12 rounded-lg object-cover" />
                               <div>
                                 <div className="font-bold text-white">{prop.title}</div>
                                 <div className="text-xs text-muted">{prop.location_text}</div>
                               </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-white font-mono">{formatPrice(prop.price_per_night)}</td>
                          <td className="px-6 py-4">
                             <button
                               disabled={isUpdating === prop.id}
                               onClick={() => handleToggleAvailability(prop.id, prop.status)}
                               className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase transition-all ${
                                 prop.status === 'approved' ? 'bg-accent/10 text-accent border border-accent/20' : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                               }`}
                             >
                               {prop.status === 'approved' ? 'Live on Map' : 'System Pending'}
                             </button>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button 
                              onClick={() => handleDeleteProperty(prop.id)}
                              disabled={isUpdating === prop.id}
                              className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center text-muted italic">No production properties found in your registry.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {(activeTab === 'Bookings' || activeTab === 'My Bookings') && (
              <section>
                <h2 className="text-xl font-bold text-white mb-6">Reservation Log</h2>
                <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
                  <table className="w-full text-left">
                    <thead className="bg-white/5 border-b border-white/10">
                      <tr>
                        <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Stay</th>
                        <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">{isHost ? 'Guest Contact' : 'Location'}</th>
                        <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Window</th>
                        <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Revenue</th>
                        <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Verification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {bookings.length > 0 ? bookings.map((booking) => (
                        <tr key={booking.id} className="hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4 text-white font-bold">{booking.property_title}</td>
                          <td className="px-6 py-4">
                            {isHost ? (
                               <div className="text-sm">
                                  <div className="text-white">{booking.guest_name}</div>
                                  <div className="text-xs text-muted">{booking.guest_email}</div>
                                  <div className="text-xs text-muted">{booking.guest_phone}</div>
                               </div>
                            ) : (
                               <div className="text-sm">
                                 <div className="text-muted text-xs uppercase mb-1">Your Contact</div>
                                 <div className="text-white text-xs">{booking.guest_name}</div>
                                 <div className="text-white text-xs">{booking.guest_phone}</div>
                               </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-muted text-xs">
                             {new Date(booking.check_in).toLocaleDateString()} - {new Date(booking.check_out).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-white font-mono">{formatPrice(booking.total_price)}</td>
                          <td className="px-6 py-4">
                            <span className="px-3 py-1 rounded-full text-[10px] bg-accent/10 text-accent font-bold uppercase">
                              {booking.status}
                            </span>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-muted italic">No booking transactions recorded.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {isListingOpen && (
          <PropertyListingForm onClose={() => setIsListingOpen(false)} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
