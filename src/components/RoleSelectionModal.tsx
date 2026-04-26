import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Home, Search, Loader2 } from 'lucide-react';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';

export default function RoleSelectionModal({ user, onComplete }: { user: any, onComplete: (role: string) => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectRole = async (role: string) => {
    setIsSubmitting(true);
    try {
      // If the user is the specific admin email, override to admin
      const finalRole = user.email === 'bipinpangeni58@gmail.com' ? 'admin' : role;
      
      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        displayName: user.displayName,
        role: finalRole
      });
      onComplete(finalRole);
    } catch (error) {
      console.error("Error setting role:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-panel rounded-3xl w-full max-w-md p-8 flex flex-col items-center text-center shadow-[0_0_50px_rgba(0,0,0,0.5)]"
      >
        <h2 className="text-2xl font-bold text-white mb-2">Welcome to AetherStay</h2>
        <p className="text-muted mb-8">How would you like to use the platform?</p>

        <div className="grid grid-cols-1 gap-4 w-full">
          <button 
            onClick={() => handleSelectRole('user')}
            disabled={isSubmitting}
            className="flex items-center p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-primary/50 transition-all group text-left"
          >
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform shrink-0">
              <Search size={24} />
            </div>
            <div className="ml-4">
              <h3 className="text-white font-semibold text-lg">I'm a Guest</h3>
              <p className="text-muted text-sm">I want to find places to stay</p>
            </div>
          </button>

          <button 
            onClick={() => handleSelectRole('host')}
            disabled={isSubmitting}
            className="flex items-center p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-accent/50 transition-all group text-left"
          >
            <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center text-accent group-hover:scale-110 transition-transform shrink-0">
              <Home size={24} />
            </div>
            <div className="ml-4">
              <h3 className="text-white font-semibold text-lg">I'm a Host</h3>
              <p className="text-muted text-sm">I want to list my properties</p>
            </div>
          </button>
        </div>

        {isSubmitting && (
          <div className="mt-6 flex items-center text-primary">
            <Loader2 className="animate-spin mr-2" size={20} />
            <span className="text-sm font-medium">Setting up your account...</span>
          </div>
        )}
      </motion.div>
    </div>
  );
}
