import React, { useState, useEffect } from 'react';
import { Search, Map as MapIcon, User, Calendar, Users, LogIn, LogOut, List, Globe, Menu } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { loginWithGoogle, logout } from '../firebase';

export default function FloatingNavbar({ 
  viewMode, 
  setViewMode,
  onOpenDashboard,
  onOpenLogin,
  user,
  userRole
}: { 
  viewMode: 'map' | 'list', 
  setViewMode: (mode: 'map' | 'list') => void,
  onOpenDashboard: () => void,
  onOpenLogin: () => void,
  user: any,
  userRole: string
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-[#0A0F1C]/90 backdrop-blur-xl border-b border-white/5 shadow-2xl' : 'bg-transparent pt-4'} pointer-events-none`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pointer-events-auto">
        <div className={`flex justify-between items-center transition-all duration-300 ${scrolled ? 'h-16 sm:h-20' : 'h-16 sm:h-20'}`}>
          {/* Logo - Left */}
          <div className="flex-1 flex items-center shrink-0">
            <div className="flex items-center space-x-2 group cursor-pointer">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 group-hover:bg-primary/30 transition-colors">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2L2 22H6.5L12 11L17.5 22H22L12 2Z" fill="#6366F1" className="drop-shadow-[0_0_8px_rgba(99,102,241,0.8)]"/>
                  <path d="M8 16H16" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" className="drop-shadow-[0_0_8px_rgba(99,102,241,0.8)]"/>
                </svg>
              </div>
              <span className="hidden lg:block text-xl font-bold text-white tracking-tight group-hover:text-primary transition-colors">AetherStay</span>
            </div>
          </div>

          {/* Smart Search - Center */}
          <div className="flex-[2] flex justify-center w-full px-2 lg:px-0">
            <motion.div 
              layout
              className={`relative flex items-center bg-white/5 border border-white/10 rounded-full overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.1)] transition-all duration-300 ${isExpanded ? 'w-full max-w-[500px]' : 'w-full max-w-[280px] sm:max-w-[340px] cursor-pointer hover:bg-white/10 hover:shadow-[0_4px_20px_rgba(99,102,241,0.15)] hover:border-white/20'}`}
              onClick={() => !isExpanded && setIsExpanded(true)}
            >
              <div className="pl-4 pr-3 py-3 flex items-center text-muted shrink-0">
                <Search size={18} />
              </div>
              
              {isExpanded ? (
                <div className="flex items-center w-full pr-3">
                  <input 
                    autoFocus
                    type="text" 
                    placeholder="Search destinations..." 
                    className="bg-transparent border-none outline-none text-white w-full text-sm placeholder:text-muted min-w-0"
                    onBlur={() => setTimeout(() => setIsExpanded(false), 200)}
                  />
                  <div className="hidden sm:flex space-x-1.5 ml-2 shrink-0 border-l border-white/10 pl-2">
                    <div className="glass-panel px-3 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-1.5 text-white/80 cursor-pointer hover:bg-white/10 transition-colors border border-white/5">
                      <Calendar size={12} className="text-primary" />
                      <span>Dates</span>
                    </div>
                    <div className="glass-panel px-3 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-1.5 text-white/80 cursor-pointer hover:bg-white/10 transition-colors border border-white/5">
                      <Users size={12} className="text-primary" />
                      <span>Add guests</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex w-full items-center justify-between pr-3 py-0.5">
                  <span className="text-sm font-medium text-white/90 select-none truncate">Anywhere</span>
                  <div className="h-4 w-[1px] bg-white/20 mx-2 shrink-0"></div>
                  <span className="text-sm font-medium text-white/90 select-none truncate">Any week</span>
                  <div className="h-4 w-[1px] bg-white/20 mx-2 shrink-0 hidden sm:block"></div>
                  <span className="text-sm font-normal text-muted select-none truncate hidden sm:block">Add guests</span>
                </div>
              )}
            </motion.div>
          </div>

          {/* Actions - Right */}
          <div className="flex-1 flex justify-end items-center space-x-3 shrink-0">
            <button 
              onClick={() => setViewMode(viewMode === 'map' ? 'list' : 'map')}
              className={`hidden sm:flex items-center justify-center h-10 px-4 rounded-full font-bold text-sm transition-all duration-300 ${viewMode === 'map' ? 'bg-primary text-white shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'bg-white/5 text-white/90 hover:bg-white/10 border border-white/10'}`}
            >
              {viewMode === 'map' ? <List size={16} className="mr-2" /> : <MapIcon size={16} className="mr-2" />}
              <span>{viewMode === 'map' ? 'List View' : 'Map View'}</span>
            </button>
            <button className="hidden lg:flex w-10 h-10 items-center justify-center rounded-full hover:bg-white/10 transition-colors text-white/80">
              <Globe size={18} />
            </button>
            
            <div className="flex items-center h-12 px-2 bg-white/5 border border-white/10 rounded-full hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:bg-white/10 transition-all cursor-pointer">
              {user ? (
                <div className="flex items-center space-x-2 pl-2">
                  <button 
                    onClick={onOpenDashboard}
                    className="flex items-center p-1 hover:text-primary transition-colors"
                    title="Dashboard"
                  >
                    <Menu size={18} className="text-white/80 mr-2" />
                    <div className="flex items-center justify-center w-8 h-8 rounded-full overflow-hidden bg-primary/20 border border-white/10">
                      {user.photoURL ? (
                        <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <User size={14} className="text-primary" />
                      )}
                    </div>
                  </button>
                </div>
              ) : (
                <button 
                  onClick={onOpenLogin}
                  className="flex items-center space-x-2 px-2 h-full group"
                >
                  <Menu size={18} className="text-white/80 group-hover:text-white transition-colors" />
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/80 group-hover:bg-primary transition-colors">
                     <User size={14} className="text-white" />
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
