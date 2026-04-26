import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, BarChart2, Calendar, Settings, Bell, ChevronRight, TrendingUp, Users, DollarSign, X, Database, Plus } from 'lucide-react';
import { db } from '../firebase';
import { collection, doc, setDoc, query, where, onSnapshot } from 'firebase/firestore';
import PropertyListingForm from './PropertyListingForm';

export default function HostDashboard({ onClose, user, properties }: { onClose: () => void, user: any, properties: any[] }) {
  const [isSeeding, setIsSeeding] = useState(false);
  const [isListingOpen, setIsListingOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('Overview');
  const [bookings, setBookings] = useState<any[]>([]);

  const hostProperties = properties.filter(p => p.hostId === user?.uid);

  useEffect(() => {
    if (!user?.uid) return;

    const q = query(collection(db, 'bookings'), where('hostId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const bookingsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setBookings(bookingsData);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  const seedData = async () => {
    setIsSeeding(true);
    try {
      const sampleProperties = [
        { id: '1', lat: 34.0522, lng: -118.2437, price: 450, name: 'The Obsidian', rating: 4.9, location: 'Downtown LA', image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&q=80&w=800', type: 'trending' },
        { id: '2', lat: 34.0622, lng: -118.2537, price: 850, name: 'Aura Heights', rating: 5.0, location: 'Beverly Hills', image: 'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&q=80&w=800', type: 'trending' },
        { id: '3', lat: 34.0422, lng: -118.2337, price: 320, name: 'Neon Loft', rating: 4.7, location: 'Arts District', image: 'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&q=80&w=800', type: 'trending' },
        { id: '4', lat: 34.0722, lng: -118.2637, price: 1200, name: 'Skyline Villa', rating: 4.95, location: 'Hollywood Hills', image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=800', type: 'premium' },
        { id: '5', lat: 34.0322, lng: -118.2237, price: 280, name: 'Zen Pod', rating: 4.6, location: 'Silver Lake', image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&q=80&w=800', type: 'premium' },
      ];

      for (const prop of sampleProperties) {
        await setDoc(doc(db, 'properties', prop.id), { ...prop, hostId: user?.uid });
      }
      alert("Dummy data seeded successfully!");
    } catch (error) {
      console.error("Error seeding data:", error);
      alert("Failed to seed data. Make sure you are logged in as an admin or host.");
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <motion.div 
      className="fixed inset-0 z-[200] bg-[#0A0F1C] text-text flex flex-col md:flex-row"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
    >
      {/* Sidebar (Desktop) */}
      <div className="hidden md:flex w-20 hover:w-64 transition-all duration-300 bg-white/5 border-r border-white/10 flex-col items-center hover:items-start py-8 group overflow-hidden shrink-0">
        <div className="flex items-center px-6 mb-12 w-full">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center shrink-0">
            <span className="font-bold text-white">A</span>
          </div>
          <span className="ml-4 font-bold text-xl text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Aether Host</span>
        </div>

        <nav className="flex-1 w-full space-y-2 px-4">
          {[
            { icon: <Home size={20} />, label: 'Overview' },
            { icon: <Calendar size={20} />, label: 'Bookings' },
            { icon: <BarChart2 size={20} />, label: 'Analytics' },
            { icon: <Settings size={20} />, label: 'Settings' },
          ].map((item, i) => (
            <div 
              key={i} 
              onClick={() => setActiveTab(item.label)}
              className={`flex items-center px-4 py-3 rounded-xl cursor-pointer transition-colors ${activeTab === item.label ? 'bg-primary/20 text-primary' : 'text-muted hover:bg-white/5 hover:text-white'}`}
            >
              <div className="shrink-0">{item.icon}</div>
              <span className="ml-4 font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">{item.label}</span>
            </div>
          ))}
        </nav>

        <div className="px-4 w-full">
          <div className="flex items-center px-4 py-3 rounded-xl cursor-pointer text-muted hover:bg-white/5 hover:text-white transition-colors" onClick={onClose}>
            <div className="shrink-0"><ChevronRight size={20} className="rotate-180" /></div>
            <span className="ml-4 font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Exit Dashboard</span>
          </div>
        </div>
      </div>

      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white/5 border-b border-white/10 shrink-0">
         <div className="flex items-center">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center shrink-0">
              <span className="font-bold text-white">A</span>
            </div>
            <span className="ml-3 font-bold text-lg text-white">Aether Host</span>
         </div>
         <button onClick={onClose} className="p-2 text-muted hover:text-white transition-colors">
            <X size={24} />
         </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-10 pb-24 md:pb-10">
        <div className="flex justify-between items-center mb-6 sm:mb-10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1 sm:mb-2">Welcome back, {user?.displayName?.split(' ')[0] || 'Host'}</h1>
            <p className="text-sm sm:text-base text-muted">Here's what's happening today.</p>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4">
            <button 
              onClick={() => setIsListingOpen(true)}
              className="hidden sm:flex px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors items-center space-x-2 text-sm font-medium shadow-[0_0_15px_rgba(99,102,241,0.4)]"
            >
              <Plus size={16} />
              <span>List Property</span>
            </button>
            <button 
              onClick={seedData}
              disabled={isSeeding}
              className="hidden sm:flex px-4 py-2 rounded-lg bg-white/5 text-white hover:bg-white/10 transition-colors items-center space-x-2 text-sm font-medium"
            >
              <Database size={16} />
              <span>{isSeeding ? 'Seeding...' : 'Seed Dummy Data'}</span>
            </button>
            <button className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors relative">
              <Bell size={16} className="sm:w-[18px] sm:h-[18px]" />
              <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 w-2 h-2 rounded-full bg-accent"></div>
            </button>
            <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-gradient-to-tr from-primary to-purple-500 p-[2px]">
              <div className="w-full h-full rounded-full bg-[#0A0F1C] flex items-center justify-center overflow-hidden">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="text-xs sm:text-sm font-bold text-white">{user?.displayName?.charAt(0) || 'H'}</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area Based on Tab */}
        {activeTab === 'Overview' && (
          <>
            {/* Properties List */}
            <h2 className="text-lg sm:text-xl font-semibold text-white mb-4 sm:mb-6">Your Properties</h2>
            <div className="glass-panel rounded-2xl overflow-x-auto">
              <table className="w-full text-left min-w-[600px]">
                <thead className="bg-white/5 border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4 text-sm font-medium text-muted">Property</th>
                    <th className="px-6 py-4 text-sm font-medium text-muted">Location</th>
                    <th className="px-6 py-4 text-sm font-medium text-muted">Price</th>
                    <th className="px-6 py-4 text-sm font-medium text-muted">Category</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {hostProperties.length > 0 ? hostProperties.map((prop, i) => (
                    <tr key={i} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 text-white font-medium flex items-center space-x-3">
                        <img src={prop.image} alt={prop.name} className="w-10 h-10 rounded-lg object-cover" />
                        <span>{prop.name}</span>
                      </td>
                      <td className="px-6 py-4 text-muted">{prop.location}</td>
                      <td className="px-6 py-4 text-white font-medium">${prop.price}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          prop.type === 'premium' ? 'bg-purple-500/20 text-purple-400' : 'bg-primary/20 text-primary'
                        }`}>
                          {prop.type}
                        </span>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-muted">No properties listed yet. Click "List Property" to get started.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'Bookings' && (
          <>
            <h2 className="text-lg sm:text-xl font-semibold text-white mb-4 sm:mb-6">Recent Bookings</h2>
            <div className="glass-panel rounded-2xl overflow-x-auto">
              <table className="w-full text-left min-w-[600px]">
                <thead className="bg-white/5 border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4 text-sm font-medium text-muted">Property</th>
                    <th className="px-6 py-4 text-sm font-medium text-muted">Guest</th>
                    <th className="px-6 py-4 text-sm font-medium text-muted">Dates</th>
                    <th className="px-6 py-4 text-sm font-medium text-muted">Total</th>
                    <th className="px-6 py-4 text-sm font-medium text-muted">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {bookings.length > 0 ? bookings.map((booking, i) => (
                    <tr key={i} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 text-white font-medium flex items-center space-x-3">
                        <img src={booking.propertyImage} alt={booking.propertyName} className="w-10 h-10 rounded-lg object-cover" />
                        <span>{booking.propertyName}</span>
                      </td>
                      <td className="px-6 py-4 text-muted">{booking.guestName}</td>
                      <td className="px-6 py-4 text-muted">
                        {new Date(booking.checkIn).toLocaleDateString()} - {new Date(booking.checkOut).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-white font-medium">${booking.price * 3}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
                          {booking.status}
                        </span>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-muted">No bookings yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'Analytics' && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <BarChart2 size={48} className="text-primary mb-4 opacity-50" />
            <h2 className="text-2xl font-bold text-white mb-2">Analytics Coming Soon</h2>
            <p className="text-muted max-w-md">We're building powerful new tools to help you track your revenue and occupancy rates.</p>
          </div>
        )}

        {activeTab === 'Settings' && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Settings size={48} className="text-primary mb-4 opacity-50" />
            <h2 className="text-2xl font-bold text-white mb-2">Settings Coming Soon</h2>
            <p className="text-muted max-w-md">Manage your payout methods, notification preferences, and account details here.</p>
          </div>
        )}
      </div>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0A0F1C]/90 backdrop-blur-lg border-t border-white/10 flex justify-around p-3 z-40">
        {[
          { icon: <Home size={20} />, label: 'Overview' },
          { icon: <Calendar size={20} />, label: 'Bookings' },
          { icon: <BarChart2 size={20} />, label: 'Analytics' },
          { icon: <Settings size={20} />, label: 'Settings' },
        ].map((item, i) => (
          <div 
            key={i} 
            onClick={() => setActiveTab(item.label)}
            className={`flex flex-col items-center p-2 rounded-xl cursor-pointer transition-colors ${activeTab === item.label ? 'text-primary' : 'text-muted hover:text-white'}`}
          >
            <div className="mb-1">{item.icon}</div>
            <span className="text-[10px] font-medium">{item.label}</span>
          </div>
        ))}
      </div>

      {/* Mobile Floating Action Button (FAB) for Listing Property */}
      <div className="md:hidden fixed bottom-20 right-4 z-50">
        <button 
          onClick={() => setIsListingOpen(true)}
          className="w-14 h-14 rounded-full bg-primary text-white flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.5)] hover:bg-primary/90 transition-colors"
        >
          <Plus size={24} />
        </button>
      </div>

      {/* Property Listing Form Overlay */}
      <AnimatePresence>
        {isListingOpen && (
          <PropertyListingForm onClose={() => setIsListingOpen(false)} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
