import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Check, Trash2, User, Home, Calendar, ShieldCheck, ShieldAlert } from 'lucide-react';
import { db } from '../firebase';
import { collection, query, getDocs, updateDoc, deleteDoc, doc, orderBy, onSnapshot } from 'firebase/firestore';
import { useCurrency } from '../contexts/CurrencyContext';

import { toast } from 'sonner';

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'properties' | 'users' | 'bookings'>('properties');
  const [properties, setProperties] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    setLoading(true);
    let unsubscribe = () => {};

    if (activeTab === 'properties') {
      const q = query(collection(db, 'properties'), orderBy('createdAt', 'desc'));
      unsubscribe = onSnapshot(q, (snapshot) => {
        setProperties(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      });
    } else if (activeTab === 'users') {
      const q = query(collection(db, 'users')); // Add orderBy if you have a createdAt field
      unsubscribe = onSnapshot(q, (snapshot) => {
        setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      });
    } else if (activeTab === 'bookings') {
      const q = query(collection(db, 'bookings'), orderBy('createdAt', 'desc'));
      unsubscribe = onSnapshot(q, (snapshot) => {
        setBookings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      });
    }

    return () => unsubscribe();
  }, [activeTab]);

  const handleApprove = async (id: string) => {
    try {
      await updateDoc(doc(db, 'properties', id), { status: 'approved' });
    } catch (err) {
      alert("Action failed");
    }
  };

  const handleReject = async (id: string) => {
    try {
      await updateDoc(doc(db, 'properties', id), { status: 'rejected' });
    } catch (err) {
      alert("Action failed");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'properties', id));
      toast.success("Property deleted successfully.");
    } catch (err: any) {
      toast.error(err.message || "Delete failed. Check permissions.");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[600] bg-bg flex"
    >
      {/* Sidebar */}
      <div className="w-64 border-r border-white/10 bg-white/5 backdrop-blur-xl p-6 flex flex-col">
        <div className="flex items-center space-x-3 mb-12">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white">
            <ShieldCheck size={24} />
          </div>
          <span className="text-xl font-bold text-white uppercase tracking-tighter">Admin Panel</span>
        </div>

        <nav className="space-y-2 flex-grow">
          {[
            { id: 'properties', label: 'Properties', icon: <Home size={18} /> },
            { id: 'users', label: 'Users', icon: <User size={18} /> },
            { id: 'bookings', label: 'All Bookings', icon: <Calendar size={18} /> },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === tab.id ? 'bg-primary text-white' : 'text-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.icon}
              <span className="font-medium text-sm">{tab.label}</span>
            </button>
          ))}
        </nav>

        <button 
          onClick={onClose}
          className="mt-auto flex items-center space-x-3 px-4 py-3 rounded-xl text-muted hover:bg-red-500/10 hover:text-red-400 transition-all"
        >
          <X size={18} />
          <span className="font-medium text-sm">Close Admin</span>
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-grow p-12 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          <header className="mb-12 flex justify-between items-end">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Management
              </h1>
              <p className="text-muted">Monitor and manage your production system.</p>
            </div>
          </header>

          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl overflow-hidden border border-white/10">
              <table className="w-full text-left">
                <thead className="bg-white/5 border-b border-white/10">
                  {activeTab === 'properties' && (
                    <tr>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Property</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Owner</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Price</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Status</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Action</th>
                    </tr>
                  )}
                  {activeTab === 'users' && (
                    <tr>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">User</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Email</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Role</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Joined</th>
                    </tr>
                  )}
                  {activeTab === 'bookings' && (
                    <tr>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Stay</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Guest</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Dates</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Price</th>
                      <th className="px-6 py-4 text-xs font-semibold text-muted uppercase">Status</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-white/5">
                  {activeTab === 'properties' && properties.map(prop => (
                    <tr key={prop.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-white">{prop.title}</div>
                        <div className="text-xs text-muted leading-tight">{prop.location_text}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-white/80">{(prop as any).owner_name}</td>
                      <td className="px-6 py-4 text-sm text-white/80">{formatPrice(prop.price_per_night)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          prop.status === 'approved' ? 'bg-accent/10 text-accent' :
                          prop.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500' :
                          'bg-red-500/10 text-red-500'
                        }`}>
                          {prop.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 flex space-x-2">
                        {prop.status === 'pending' && (
                          <>
                            <button 
                              onClick={() => handleApprove(prop.id)}
                              className="p-1.5 rounded-lg bg-accent/20 text-accent hover:bg-accent hover:text-white transition-all"
                              title="Approve"
                            >
                              <Check size={16} />
                            </button>
                            <button 
                              onClick={() => handleReject(prop.id)}
                              className="p-1.5 rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                              title="Reject"
                            >
                              <ShieldAlert size={16} />
                            </button>
                          </>
                        )}
                        <button 
                          onClick={() => handleDelete(prop.id)}
                          className="p-1.5 rounded-lg bg-white/5 text-muted hover:text-red-500 transition-all"
                          title="Delete Property"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {activeTab === 'users' && users.map(user => (
                    <tr key={user.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 text-white font-medium">{user.name}</td>
                      <td className="px-6 py-4 text-muted text-sm">{user.email}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          user.role === 'admin' ? 'bg-purple-500/10 text-purple-400' :
                          user.role === 'host' ? 'bg-blue-500/10 text-blue-400' :
                          'bg-white/10 text-white/50'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-muted text-xs">
                        {new Date(user.created_at || '').toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {activeTab === 'bookings' && bookings.map(booking => (
                    <tr key={booking.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 text-white font-medium">{booking.property_title}</td>
                      <td className="px-6 py-4 text-white/80 text-sm">{booking.guest_name}</td>
                      <td className="px-6 py-4 text-muted text-xs">
                        {booking.check_in} to {booking.check_out}
                      </td>
                      <td className="px-6 py-4 text-white text-sm">{formatPrice(booking.total_price)}</td>
                      <td className="px-6 py-4">
                         <span className="px-2 py-1 rounded-full text-[10px] bg-accent/10 text-accent font-bold uppercase">
                           {booking.status}
                         </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
