import React, { useState } from 'react';
import { Search, Map as MapIcon, User, Calendar, Users, LogIn, LogOut, List } from 'lucide-react';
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

  return (
    <div className="fixed top-4 sm:top-6 left-0 right-0 z-50 flex justify-center px-2 sm:px-4 pointer-events-none">
      <motion.div 
        layout
        className="glass-panel rounded-full flex items-center p-1.5 sm:p-2 pointer-events-auto max-w-[95vw]"
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        {/* Logo */}
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-white/5 mr-2">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 22H6.5L12 11L17.5 22H22L12 2Z" fill="#6366F1" className="drop-shadow-[0_0_8px_rgba(99,102,241,0.8)]"/>
            <path d="M8 16H16" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" className="drop-shadow-[0_0_8px_rgba(99,102,241,0.8)]"/>
          </svg>
        </div>

        {/* Smart Search */}
        <motion.div 
          layout
          className={`relative flex items-center bg-white/5 rounded-full overflow-hidden transition-all duration-300 ${isExpanded ? 'w-[220px] sm:w-[400px]' : 'w-[130px] sm:w-[200px] cursor-pointer hover:bg-white/10'}`}
          onClick={() => !isExpanded && setIsExpanded(true)}
        >
          <div className="pl-3 sm:pl-4 pr-1 sm:pr-2 py-2 sm:py-2.5 flex items-center text-muted">
            <Search size={18} />
          </div>
          
          {isExpanded ? (
            <div className="flex items-center w-full pr-2">
              <input 
                autoFocus
                type="text" 
                placeholder="Where to next?" 
                className="bg-transparent border-none outline-none text-text w-full text-xs sm:text-sm placeholder:text-muted/70 min-w-0"
                onBlur={() => setTimeout(() => setIsExpanded(false), 200)}
              />
              <div className="hidden sm:flex space-x-1 ml-2 shrink-0">
                <div className="glass-pill px-3 py-1 text-xs flex items-center space-x-1 text-text/80 cursor-pointer hover:bg-white/20 transition-colors">
                  <Calendar size={12} />
                  <span>Date</span>
                </div>
                <div className="glass-pill px-3 py-1 text-xs flex items-center space-x-1 text-text/80 cursor-pointer hover:bg-white/20 transition-colors">
                  <Users size={12} />
                  <span>Guests</span>
                </div>
              </div>
            </div>
          ) : (
            <span className="text-xs sm:text-sm text-text/80 select-none truncate pr-2">Where to next?</span>
          )}
        </motion.div>

        {/* Actions */}
        <div className="flex items-center ml-1 sm:ml-2 space-x-1 sm:space-x-2 shrink-0">
          <button 
            onClick={() => setViewMode(viewMode === 'map' ? 'list' : 'map')}
            className={`flex items-center justify-center h-9 sm:h-10 px-3 sm:px-4 rounded-full transition-all duration-300 ${viewMode === 'map' ? 'bg-primary text-white shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'bg-white/5 text-text hover:bg-white/10'}`}
          >
            {viewMode === 'map' ? <List size={16} className="sm:mr-2" /> : <MapIcon size={16} className="sm:mr-2" />}
            <span className="hidden sm:inline text-sm font-medium">{viewMode === 'map' ? 'Show List' : 'Show Map'}</span>
          </button>
          
          {user ? (
            <div className="flex items-center space-x-1 sm:space-x-2">
              {(userRole === 'host' || userRole === 'admin') && (
                <button 
                  onClick={onOpenDashboard}
                  className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/5 text-text hover:bg-white/10 transition-colors overflow-hidden"
                  title="Dashboard"
                >
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <User size={16} />
                  )}
                </button>
              )}
              <button 
                onClick={logout}
                className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/5 text-text hover:bg-white/10 transition-colors"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button 
              onClick={onOpenLogin}
              className="flex items-center justify-center h-9 sm:h-10 px-3 sm:px-4 rounded-full bg-white/5 text-text hover:bg-white/10 transition-colors"
            >
              <LogIn size={16} className="sm:mr-2" />
              <span className="hidden sm:inline text-sm font-medium">Log In</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
