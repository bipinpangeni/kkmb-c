/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import FloatingNavbar from './components/FloatingNavbar';
import FilterRibbon from './components/FilterRibbon';
import AetherMap from './components/AetherMap';
import PropertyCardGlass from './components/PropertyCardGlass';
import PropertyDetails from './components/PropertyDetails';
import HostDashboard from './components/HostDashboard';
import LoginPage from './components/LoginPage';
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, onSnapshot, doc, getDoc, setDoc } from 'firebase/firestore';

export default function App() {
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [activeId, setActiveId] = useState<number | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<any | null>(null);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [user, setUser] = useState<any | null>(null);
  const [userRole, setUserRole] = useState<string>('user');
  const [properties, setProperties] = useState<any[]>([]);

  useEffect(() => {
    let unsubscribeUser: (() => void) | null = null;
    
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (unsubscribeUser) {
        unsubscribeUser();
        unsubscribeUser = null;
      }
      
      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);
        unsubscribeUser = onSnapshot(userRef, (userSnap) => {
          if (userSnap.exists()) {
            setUserRole(userSnap.data().role);
          }
        });
        setUser(currentUser);
      } else {
        setUser(null);
        setUserRole('user');
      }
    });

    const unsubscribeProps = onSnapshot(collection(db, 'properties'), (snapshot) => {
      const propsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setProperties(propsData);
    }, (error) => {
      console.error("Error fetching properties:", error);
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUser) unsubscribeUser();
      unsubscribeProps();
    };
  }, []);

  // When a card is clicked in list mode, we might want to open details
  const handleCardClick = (prop: any) => {
    setActiveId(prop.id);
    setSelectedProperty(prop);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-bg text-text">
      <FloatingNavbar 
        viewMode={viewMode} 
        setViewMode={setViewMode} 
        onOpenDashboard={() => setIsDashboardOpen(true)}
        onOpenLogin={() => setShowLogin(true)}
        user={user}
        userRole={userRole}
      />
      <FilterRibbon />

      {/* Map Layer */}
      <AetherMap 
        properties={properties}
        activeId={activeId} 
        setActiveId={setActiveId} 
        onOpenDetails={(prop) => setSelectedProperty(prop)}
      />

      {/* List View Overlay */}
      <AnimatePresence>
        {viewMode === 'list' && (
          <div className="absolute inset-x-0 bottom-0 z-30 h-[70vh] bg-[#0A0F1C]/95 backdrop-blur-xl border-t border-white/10 rounded-t-3xl p-6 overflow-y-auto pointer-events-auto hide-scrollbar">
            <div className="max-w-7xl mx-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">All Properties</h2>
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

      {/* Property Details Overlay */}
      <AnimatePresence>
        {selectedProperty && (
          <PropertyDetails 
            property={selectedProperty} 
            onClose={() => setSelectedProperty(null)} 
          />
        )}
      </AnimatePresence>

      {/* Host Dashboard Overlay */}
      <AnimatePresence>
        {isDashboardOpen && (
          <HostDashboard onClose={() => setIsDashboardOpen(false)} user={user} properties={properties} />
        )}
      </AnimatePresence>

      {/* Full Screen Login Page */}
      <AnimatePresence>
        {showLogin && (
          <LoginPage onClose={() => setShowLogin(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

