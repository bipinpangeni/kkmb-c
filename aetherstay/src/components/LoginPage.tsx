import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Home, Search, Loader2, X, Map as MapIcon, Mail, Lock, ArrowLeft, User as UserIcon, Phone } from 'lucide-react';
import { loginWithGoogle, signupWithEmail, loginWithEmail } from '../firebase';
import { db } from '../firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export default function LoginPage({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'role' | 'auth'>('role');
  const [selectedRole, setSelectedRole] = useState<'user' | 'host'>('user');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleRoleSelect = (role: 'user' | 'host') => {
    setSelectedRole(role);
    setStep('auth');
  };

  const handleGoogleLogin = async () => {
    setIsSubmitting(true);
    setError('');
    try {
      const user = await loginWithGoogle();
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        
        // Only set the role if it's a new user
        if (!userSnap.exists()) {
          const finalRole = user.email === 'bipinpangeni58@gmail.com' ? 'admin' : selectedRole;
          await setDoc(userRef, {
            email: user.email,
            displayName: user.displayName || email.split('@')[0],
            role: finalRole
          });
        }
        onClose();
      }
    } catch (err: any) {
      console.error("Google login failed", err);
      setError(err.message || "Google login failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      if (authMode === 'signup') {
        const cred = await signupWithEmail(email, password);
        const finalRole = cred.user.email === 'bipinpangeni58@gmail.com' ? 'admin' : selectedRole;
        await setDoc(doc(db, 'users', cred.user.uid), {
          email: cred.user.email,
          displayName: name || email.split('@')[0],
          phoneNumber: phone,
          role: finalRole
        });
      } else {
        await loginWithEmail(email, password);
      }
      onClose();
    } catch (err: any) {
      console.error("Email auth failed", err);
      if (err.code === 'auth/network-request-failed') {
        setError("Network error. Please check your internet connection or disable any adblockers.");
      } else if (err.code === 'auth/email-already-in-use') {
        setError("This email is already in use. Please sign in instead.");
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        setError("Invalid email or password.");
      } else {
        setError(err.message || "Authentication failed. Please check your credentials.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed inset-0 z-[500] flex flex-col md:flex-row bg-bg"
    >
      {/* Left Side - Branding/Image */}
      <div className="hidden md:flex flex-1 relative overflow-hidden bg-[#0A0F1C]">
        <img 
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&q=80&w=1600" 
          alt="Luxury Property" 
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0F1C]/80 to-transparent"></div>
        <div className="relative z-10 p-12 flex flex-col justify-between h-full">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <MapIcon size={20} className="text-white" />
            </div>
            <span className="text-2xl font-bold text-white tracking-tight">AetherStay</span>
          </div>
          <div>
            <h1 className="text-5xl font-bold text-white mb-6 leading-tight">
              Discover your next <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-400">extraordinary</span> stay.
            </h1>
            <p className="text-lg text-muted max-w-md">
              Join our exclusive network of premium properties and discerning travelers.
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 relative overflow-y-auto">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-muted hover:text-white hover:bg-white/10 transition-colors"
        >
          <X size={20} />
        </button>

        <div className="w-full max-w-md">
          <div className="md:hidden flex items-center justify-center space-x-2 mb-10">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <MapIcon size={16} className="text-white" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">AetherStay</span>
          </div>

          {step === 'role' ? (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-center"
            >
              <div className="mb-10">
                <h2 className="text-3xl font-bold text-white mb-3">Welcome</h2>
                <p className="text-muted">How would you like to use AetherStay?</p>
              </div>

              <div className="space-y-4">
                <button 
                  onClick={() => handleRoleSelect('user')}
                  className="w-full flex items-center p-5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-primary/50 transition-all group text-left relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="relative z-10 w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform shrink-0">
                    <Search size={24} />
                  </div>
                  <div className="relative z-10 ml-5">
                    <h3 className="text-white font-semibold text-lg">I'm a Guest</h3>
                    <p className="text-muted text-sm mt-1">I want to find places to stay</p>
                  </div>
                </button>

                <button 
                  onClick={() => handleRoleSelect('host')}
                  className="w-full flex items-center p-5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-accent/50 transition-all group text-left relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-accent/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="relative z-10 w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center text-accent group-hover:scale-110 transition-transform shrink-0">
                    <Home size={24} />
                  </div>
                  <div className="relative z-10 ml-5">
                    <h3 className="text-white font-semibold text-lg">I'm a Host</h3>
                    <p className="text-muted text-sm mt-1">I want to list my properties</p>
                  </div>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <button 
                onClick={() => setStep('role')}
                className="flex items-center text-muted hover:text-white transition-colors mb-8 text-sm font-medium"
              >
                <ArrowLeft size={16} className="mr-2" />
                Back to Role Selection
              </button>

              <div className="mb-8">
                <h2 className="text-3xl font-bold text-white mb-2">
                  {authMode === 'signup' ? 'Create Account' : 'Welcome Back'}
                </h2>
                <p className="text-muted">
                  {authMode === 'signup' 
                    ? `Signing up as a ${selectedRole === 'host' ? 'Host' : 'Guest'}` 
                    : 'Enter your details to sign in'}
                </p>
              </div>

              {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleEmailAuth} className="space-y-4 mb-6">
                {authMode === 'signup' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted uppercase tracking-wider">Full Name</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <UserIcon size={18} className="text-muted" />
                        </div>
                        <input 
                          type="text" 
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white outline-none focus:border-primary transition-colors" 
                          placeholder="John Doe" 
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted uppercase tracking-wider">Phone Number</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <Phone size={18} className="text-muted" />
                        </div>
                        <input 
                          type="tel" 
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white outline-none focus:border-primary transition-colors" 
                          placeholder="+1 234 567 8900" 
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted uppercase tracking-wider">Email Address</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Mail size={18} className="text-muted" />
                    </div>
                    <input 
                      type="email" 
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white outline-none focus:border-primary transition-colors" 
                      placeholder="you@example.com" 
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted uppercase tracking-wider">Password</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Lock size={18} className="text-muted" />
                    </div>
                    <input 
                      type="password" 
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white outline-none focus:border-primary transition-colors" 
                      placeholder="••••••••" 
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="w-full py-3 mt-4 rounded-xl font-semibold text-white bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-all disabled:opacity-50 flex justify-center items-center"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : (authMode === 'signup' ? 'Sign Up' : 'Sign In')}
                </button>
              </form>

              <div className="relative flex items-center py-4">
                <div className="flex-grow border-t border-white/10"></div>
                <span className="flex-shrink-0 mx-4 text-muted text-sm">or</span>
                <div className="flex-grow border-t border-white/10"></div>
              </div>

              <button 
                type="button"
                onClick={handleGoogleLogin}
                disabled={isSubmitting}
                className="w-full mt-4 py-3 rounded-xl font-medium text-white bg-white/5 border border-white/10 hover:bg-white/10 transition-colors flex justify-center items-center"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5 mr-3" />
                Continue with Google
              </button>

              <div className="mt-8 text-center text-sm text-muted">
                {authMode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
                <button 
                  type="button"
                  onClick={() => setAuthMode(authMode === 'signup' ? 'login' : 'signup')}
                  className="text-primary hover:text-primary/80 font-medium transition-colors"
                >
                  {authMode === 'signup' ? 'Sign In' : 'Sign Up'}
                </button>
              </div>
            </motion.div>
          )}
          
          <p className="text-center text-xs text-muted mt-10">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
