/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Settings } from 'lucide-react';
import FloatingNavbar from './components/FloatingNavbar';
import FilterRibbon from './components/FilterRibbon';
import AetherMap from './components/AetherMap';
import PropertyCardGlass from './components/PropertyCardGlass';
import PropertyDetails from './components/PropertyDetails';
import HostDashboard from './components/HostDashboard';
import LoginPage from './components/LoginPage';
import AdminPanel from './components/AdminPanel';
import MobileNavbar, { TabType } from './components/MobileNavbar';
import HotelsView from './components/HotelsView';
import BookingsView from './components/BookingsView';
import ProfileView from './components/ProfileView';
import { Property } from './types';
import { db } from './firebase';
import { collection, query, where, onSnapshot, limit, orderBy } from 'firebase/firestore';
import { useAuth } from './contexts/AuthContext';
import { useNotifications } from './contexts/NotificationContext';
import { Bell } from 'lucide-react';
import { Toaster } from 'sonner';

export default function App() {
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const { user } = useAuth();
  const { permission, requestPermission } = useNotifications();
  const [properties, setProperties] = useState<Property[]>([]);

  useEffect(() => {
    // Optimization: Add limit and ordering to prevent slow snapshots as collection grows
    const q = query(
      collection(db, 'properties'), 
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const props = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Property[];
      setProperties(props);
    });

    return () => unsubscribe();
  }, []);

  const handleCardClick = (prop: Property) => {
    setActiveId(prop.id);
    setSelectedProperty(prop);
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'hotels':
        return <HotelsView properties={properties} onOpenDetails={setSelectedProperty} />;
      case 'bookings':
        return <BookingsView user={user} />;
      case 'profile':
        return <ProfileView user={user} />;
      default:
        return null; // Home is the map/list view
    }
  };

  const showMapOrList = activeTab === 'home';

  return (
    <div className="relative w-full h-screen overflow-hidden bg-bg text-text">
      <Toaster 
        position="top-right" 
        expand={false} 
        richColors 
        theme="dark"
        toastOptions={{
          style: {
            background: 'rgba(10, 15, 28, 0.9)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '16px',
            color: '#fff',
          }
        }}
      />
      {/* Conditionally hide top navbar on mobile when not in home tab if needed */}
      {showMapOrList && (
        <FloatingNavbar 
          viewMode={viewMode} 
          setViewMode={setViewMode} 
          onOpenDashboard={() => setIsDashboardOpen(true)}
          onOpenLogin={() => setShowLogin(true)}
          user={user}
          userRole={user?.role || 'guest'}
        />
      )}

      {showMapOrList && <FilterRibbon />}

      {/* Notification Permission Prompt */}
      {user && permission === 'default' && (
        <motion.div 
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed top-24 left-1/2 -translate-x-1/2 z-[400] w-full max-w-sm px-4"
        >
          <div className="glass-panel p-4 rounded-2xl border border-primary/30 flex items-center justify-between shadow-2xl">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                <Bell size={20} className="animate-pulse" />
              </div>
              <div>
                <p className="text-sm font-bold text-white leading-tight">Enable Notifications</p>
                <p className="text-[10px] text-muted leading-tight">Get alerts for bookings & stays.</p>
              </div>
            </div>
            <button 
              onClick={requestPermission}
              className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
            >
              Allow
            </button>
          </div>
        </motion.div>
      )}

      {/* Admin Button (Only for Admin) */}
      {user?.role === 'admin' && (
        <button 
          onClick={() => setIsAdminOpen(true)}
          className="fixed bottom-24 right-6 z-40 w-12 h-12 rounded-full glass-panel flex items-center justify-center text-primary hover:scale-110 transition-transform shadow-lg"
          title="Admin Panel"
        >
          <Settings size={22} />
        </button>
      )}

      <AnimatePresence mode="wait">
        {showMapOrList ? (
          <motion.div 
            key="home-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-full"
          >
            <AetherMap 
              properties={properties}
              activeId={activeId} 
              setActiveId={setActiveId} 
              onOpenDetails={(prop) => setSelectedProperty(prop)}
            />

            <AnimatePresence>
              {viewMode === 'list' && (
                <div className="absolute inset-x-0 bottom-0 z-30 h-[70vh] bg-[#0A0F1C]/95 backdrop-blur-xl border-t border-white/10 rounded-t-3xl p-6 overflow-y-auto pointer-events-auto hide-scrollbar md:pb-6 pb-24">
                  <div className="max-w-7xl mx-auto">
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-2xl font-bold text-white">Approved Stays</h2>
                      <button onClick={() => setViewMode('map')} className="p-2 glass-panel rounded-full text-white hover:bg-white/10 transition-colors">
                        <X size={20} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {properties.map(prop => (
                        <PropertyCardGlass 
                          key={prop.id} 
                          property={prop} 
                          isActive={activeId === prop.id} 
                          onClick={() => handleCardClick(prop)}
                          size="responsive"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="w-full h-full pt-4"
          >
            {renderActiveTab()}
          </motion.div>
        )}
      </AnimatePresence>

      <MobileNavbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <AnimatePresence>
        {selectedProperty && (
          <PropertyDetails 
            property={selectedProperty} 
            onClose={() => setSelectedProperty(null)} 
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDashboardOpen && (
          <HostDashboard 
            onClose={() => setIsDashboardOpen(false)} 
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAdminOpen && (
          <AdminPanel onClose={() => setIsAdminOpen(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLogin && (
          <LoginPage onClose={() => setShowLogin(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

