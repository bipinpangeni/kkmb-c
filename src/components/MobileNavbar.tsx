import React from 'react';
import { Home, Hotel, BookOpen, User } from 'lucide-react';
import { motion } from 'motion/react';

export type TabType = 'home' | 'hotels' | 'bookings' | 'profile';

interface MobileNavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

export default function MobileNavbar({ activeTab, setActiveTab }: MobileNavbarProps) {
  const tabs = [
    { id: 'home' as const, label: 'Home', icon: Home },
    { id: 'hotels' as const, label: 'Hotels', icon: Hotel },
    { id: 'bookings' as const, label: 'Bookings', icon: BookOpen },
    { id: 'profile' as const, label: 'Profile', icon: User },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-bg/80 backdrop-blur-xl border-t border-white/10 px-6 py-3 pb-8">
      <div className="flex justify-between items-center max-w-md mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="relative flex flex-col items-center gap-1 group"
            >
              <div className={`p-2 rounded-2xl transition-all duration-300 ${
                isActive ? 'bg-primary/20 text-primary shadow-[0_0_15px_rgba(99,102,241,0.3)]' : 'text-muted hover:text-white'
              }`}>
                <Icon size={22} />
              </div>
              <span className={`text-[10px] font-medium transition-colors ${
                isActive ? 'text-primary' : 'text-muted'
              }`}>
                {tab.label}
              </span>
              
              {isActive && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute -bottom-2 w-1 h-1 rounded-full bg-primary"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
