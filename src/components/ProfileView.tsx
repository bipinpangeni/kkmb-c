import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { User, Mail, Phone, Save, Loader2, LogOut, Shield } from 'lucide-react';
import { db, auth } from '../firebase';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { toast } from 'sonner';
import { getFriendlyErrorMessage } from '../lib/error-handler';

export default function ProfileView({ user }: { user: any }) {
  const [name, setName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [isUpdating, setIsUpdating] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', msg: string } | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.uid) return;
      const docRef = doc(db, 'users', user.uid);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        setName(data.name || user.displayName || '');
        setPhone(data.phone || '');
        setEmail(data.email || user.email || '');
      }
    };
    fetchProfile();
  }, [user]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    
    setIsUpdating(true);
    setStatus(null);
    
    try {
      // Update Firebase Auth profile
      await updateProfile(auth.currentUser!, {
        displayName: name
      });
      
      // Update Firestore
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        name,
        phone,
        updatedAt: new Date().toISOString()
      });
      
      toast.success('Profile updated successfully!');
    } catch (error: any) {
      console.error("Profile update error:", error);
      const friendlyMsg = getFriendlyErrorMessage(error);
      toast.error(friendlyMsg);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg p-6 pb-32 overflow-y-auto">
      <div className="max-w-md mx-auto w-full">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-2">My Profile</h2>
          <p className="text-muted text-sm">Update your personal information and preferences.</p>
        </div>

        <div className="flex flex-col items-center mb-10">
          <div className="relative group">
            <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center border-2 border-primary/30 overflow-hidden ring-4 ring-primary/5">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User size={40} className="text-primary" />
              )}
            </div>
          </div>
          <div className="mt-4 text-center">
            <h3 className="text-xl font-bold text-white">{name || 'Guest User'}</h3>
            <div className="flex items-center justify-center gap-1.5 mt-1">
              <Shield size={14} className="text-primary" />
              <span className="text-xs font-medium text-primary uppercase tracking-widest">{user?.role || 'Guest'}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleUpdate} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-widest ml-1">Full Name</label>
            <div className="relative">
              <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-4 text-white outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
                placeholder="Your full name"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-widest ml-1">Email Address</label>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input 
                type="email" 
                disabled
                value={email}
                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-4 text-muted outline-none cursor-not-allowed"
                placeholder="your@email.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-muted uppercase tracking-widest ml-1">Phone Number</label>
            <div className="relative">
              <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input 
                type="tel" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-4 text-white outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
                placeholder="+1 234 567 8900"
              />
            </div>
          </div>

          <button 
            type="submit"
            disabled={isUpdating}
            className="w-full py-4 rounded-2xl font-bold text-white bg-primary shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:translate-y-0 flex items-center justify-center gap-2 mt-8"
          >
            {isUpdating ? <Loader2 size={20} className="animate-spin" /> : (
              <>
                <Save size={20} />
                Save Changes
              </>
            )}
          </button>
        </form>

        <div className="mt-12 pt-8 border-t border-white/5">
          <button 
            onClick={() => auth.signOut()}
            className="w-full py-4 rounded-2xl font-bold text-red-400 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 transition-all flex items-center justify-center gap-2"
          >
            <LogOut size={20} />
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}
