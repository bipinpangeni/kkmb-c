import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { X, Loader2, UploadCloud, Plus, Trash2, CreditCard, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { getFriendlyErrorMessage } from '../lib/error-handler';
import { useCurrency } from '../contexts/CurrencyContext';

export default function PropertyListingForm({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [rooms, setRooms] = useState<{id: string, name: string, price_per_night: number, capacity: number, description: string}[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    price_per_night: '',
    location_text: '',
    latitude: '',
    longitude: '',
    description: '',
    video_url: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [locationStatus, setLocationStatus] = useState('Detecting location...');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  
  // Payment state
  const [showPayment, setShowPayment] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'esewa' | 'paypal'>('card');
  const { formatPrice, currencyCode, exchangeRate } = useCurrency();

  // Helper to compress image and convert to Base64 for ultimate reliability
  // This bypasses potential network issues with separate storage buckets
  const compressImageToBase64 = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // Compact dimensions to keep Firestore document size small (< 1MB)
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(img.src);

        // Convert to Base64 string
        const base64 = canvas.toDataURL('image/jpeg', 0.6); // 0.6 quality keeps it tiny (~50-80KB)
        resolve(base64);
      };
      img.onerror = (err) => reject(err);
    });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      // Append new files to existing ones (limit to 4 images if 1 video, etc, but let's just limit images to 5)
      const newFiles = [...imageFiles, ...files].slice(0, 5); 
      setImageFiles(newFiles);
      
      const newPreviews = newFiles.map(file => URL.createObjectURL(file));
      // Cleanup old previews
      imagePreviews.forEach(url => URL.revokeObjectURL(url));
      setImagePreviews(newPreviews);
    }
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.size > 800 * 1024) { // Warn about Firestore limit
        toast.warning("Video is large and may fail to save. Keep under 800KB for this demo.");
      }
      setVideoFile(file);
      if (videoPreview) URL.revokeObjectURL(videoPreview);
      setVideoPreview(URL.createObjectURL(file));
    }
  };

  const removeVideo = () => {
    setVideoFile(null);
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setVideoPreview(null);
  };

  const removeImage = (indexToRemove: number) => {
    const newFiles = imageFiles.filter((_, idx) => idx !== indexToRemove);
    const newPreviews = imagePreviews.filter((_, idx) => idx !== indexToRemove);
    setImageFiles(newFiles);
    setImagePreviews(newPreviews);
  };

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            latitude: position.coords.latitude.toString(),
            longitude: position.coords.longitude.toString()
          }));
          setLocationStatus('📍 Location detected automatically');
        },
        (error) => {
          console.error("Error getting location:", error);
          setLocationStatus('⚠️ Could not detect location. Manual entry needed.');
          setFormData(prev => ({
            ...prev,
            latitude: '34.0522',
            longitude: '-118.2437'
          }));
        },
        { timeout: 5000, enableHighAccuracy: false } // Avoid hanging for too long
      );
    } else {
      setLocationStatus('⚠️ Geolocation not supported');
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (imageFiles.length === 0) {
      toast.error('Please upload at least one image.');
      return;
    }
    if (rooms.length === 0) {
      toast.error('Please add at least one room variety.');
      return;
    }
    if (!user) {
      toast.error('You must be logged in to list a property.');
      return;
    }
    // Instead of direct submit, open the payment gateway
    setShowPayment(true);
  };

  const handleFinalSubmit = async () => {
    setIsProcessingPayment(true);
    
    // Simulate payment processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsProcessingPayment(false);
    setShowPayment(false);

    setIsSubmitting(true);
    setUploadProgress(0);
    setError('');
    
    try {
      // 1. Process Images locally (Super fast)
      setUploadProgress(20);
      const base64Images = await Promise.all(imageFiles.map(file => compressImageToBase64(file)));
      
      if (videoFile) {
        // Convert local video to base64
        const videoBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(videoFile);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = error => reject(error);
        });
        base64Images.push(videoBase64);
      } else if (formData.video_url.trim() !== '') {
        base64Images.push(formData.video_url.trim());
      }
      setUploadProgress(50);

      // 2. Direct Sync to Firestore
      // Convert host inputted local currency prices to USD for secure uniform database storage
      await addDoc(collection(db, 'properties'), {
        ...formData,
        price_per_night: parseFloat(formData.price_per_night) / exchangeRate,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        owner_id: user.uid,
        owner_name: user.displayName,
        images: base64Images, // Storing as Base64 array
        rooms: rooms.map(r => ({...r, price_per_night: parseFloat(r.price_per_night.toString()) / exchangeRate, capacity: parseInt(r.capacity.toString())})),
        status: 'pending',
        type: 'trending',
        rating: 5.0,
        createdAt: new Date().toISOString()
      });
      setUploadProgress(100);

      toast.success("Listing submitted via Secure-Link! Waiting for approval.");
      onClose();
    } catch (err: any) {
      console.error("Error adding property: ", err);
      const friendlyMsg = getFriendlyErrorMessage(err);
      setError(friendlyMsg);
      toast.error(friendlyMsg);
    } finally {
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="glass-panel rounded-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="flex justify-between items-center p-6 border-b border-white/10 shrink-0">
          <h2 className="text-xl font-bold text-white">List Production Property</h2>
          <button onClick={onClose} className="text-muted hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>
        
        {!showPayment ? (
          <form onSubmit={handleInitialSubmit} className="p-6 overflow-y-auto flex-1 space-y-4 hide-scrollbar">
            
            <div className="space-y-1">
            <label className="text-xs font-medium text-muted uppercase tracking-wider">Property Title</label>
            <input required type="text" name="title" value={formData.title} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="e.g. Modern Cliff House" />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted uppercase tracking-wider">Detailed Description</label>
            <textarea required name="description" value={formData.description} onChange={handleChange} rows={3} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors resize-none" placeholder="Features, view, vibes..."></textarea>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Base Price / Night ({currencyCode})</label>
              <input required type="number" name="price_per_night" value={formData.price_per_night} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="e.g. 199" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Location Text</label>
               <input required type="text" name="location_text" value={formData.location_text} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="e.g. Bali, Indonesia" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Latitude</label>
              <input required type="text" name="latitude" value={formData.latitude} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Longitude</label>
              <input required type="text" name="longitude" value={formData.longitude} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted uppercase tracking-wider">Property Video Tour</label>
            {!videoFile ? (
              <div 
                onClick={() => videoInputRef.current?.click()}
                className="w-full h-16 rounded-xl border-2 border-dashed border-white/20 flex items-center justify-center cursor-pointer hover:border-[#F44336] transition-colors bg-white/5 group"
              >
                <div className="flex items-center space-x-2 text-muted group-hover:text-[#F44336] transition-colors">
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
                  </div>
                  <span className="text-xs font-medium">Upload Demo Video (.mp4)</span>
                </div>
              </div>
            ) : (
              <div className="relative w-full h-32 rounded-xl border border-white/20 overflow-hidden bg-black flex items-center justify-center">
                {videoPreview && (
                  <video src={videoPreview} autoPlay muted loop playsInline className="w-full h-full object-cover opacity-80" />
                )}
                <button 
                  type="button" 
                  onClick={removeVideo} 
                  className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-full hover:bg-red-500 transition-colors z-10"
                >
                  <X size={16} />
                </button>
              </div>
            )}
            <input 
              type="file" 
              ref={videoInputRef} 
              onChange={handleVideoChange} 
              accept="video/*" 
              className="hidden" 
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted uppercase tracking-wider">Property Photos (Up to 5)</label>
            <div className="grid grid-cols-3 gap-2">
              {imagePreviews.map((preview, idx) => (
                <div key={idx} className="relative w-full h-24 rounded-xl overflow-hidden border border-white/20">
                  <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  <button 
                    type="button" 
                    onClick={() => removeImage(idx)} 
                    className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full hover:bg-red-500/80 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
              {imagePreviews.length < 5 && (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-24 rounded-xl border-2 border-dashed border-white/20 flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors bg-white/5"
                >
                  <UploadCloud size={24} className="text-muted mb-1" />
                  <span className="text-[10px] text-muted text-center leading-tight">Add Photo</span>
                </div>
              )}
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageChange} 
              accept="image/*" 
              multiple
              className="hidden" 
            />
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Room Varieties</label>
              <button 
                type="button" 
                onClick={() => setRooms([...rooms, { id: Date.now().toString(), name: '', price_per_night: parseFloat(formData.price_per_night) || 0, capacity: 2, description: '' }])}
                className="text-xs font-bold text-accent flex items-center space-x-1 hover:text-accent/80 transition-colors"
              >
                <Plus size={14} />
                <span>Add Room</span>
              </button>
            </div>
            
            {rooms.map((room, index) => (
              <div key={room.id} className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-3 relative">
                <button 
                  type="button" 
                  onClick={() => setRooms(rooms.filter((_, i) => i !== index))}
                  className="absolute top-3 right-3 text-red-400 hover:text-red-300 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
                <div className="grid grid-cols-2 pr-8 gap-3">
                  <div>
                    <label className="text-[10px] text-muted uppercase tracking-wider mb-1 block">Room Name/Type</label>
                    <input 
                      required 
                      type="text" 
                      value={room.name} 
                      onChange={(e) => {
                        const newRooms = [...rooms];
                        newRooms[index].name = e.target.value;
                        setRooms(newRooms);
                      }} 
                      placeholder="e.g. Premium Suite AC"
                      className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted uppercase tracking-wider mb-1 block">Price ({currencyCode})</label>
                    <input 
                      required 
                      type="number" 
                      value={room.price_per_night} 
                      onChange={(e) => {
                        const newRooms = [...rooms];
                        newRooms[index].price_per_night = parseFloat(e.target.value) || 0;
                        setRooms(newRooms);
                      }} 
                      className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-3">
                  <div className="col-span-1">
                    <label className="text-[10px] text-muted uppercase tracking-wider mb-1 block">Guests</label>
                    <input 
                      required 
                      type="number" 
                      value={room.capacity} 
                      onChange={(e) => {
                        const newRooms = [...rooms];
                        newRooms[index].capacity = parseInt(e.target.value) || 1;
                        setRooms(newRooms);
                      }} 
                      className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="text-[10px] text-muted uppercase tracking-wider mb-1 block">Details</label>
                    <input 
                      required 
                      type="text" 
                      value={room.description} 
                      onChange={(e) => {
                        const newRooms = [...rooms];
                        newRooms[index].description = e.target.value;
                        setRooms(newRooms);
                      }} 
                      placeholder="e.g. Free Wi-Fi, King Bed"
                      className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>
              </div>
            ))}
            {rooms.length === 0 && (
              <div className="text-center p-4 border border-dashed border-white/20 rounded-xl text-muted text-xs">
                No rooms added yet. Properties require at least one room.
              </div>
            )}
          </div>

          <p className="text-xs text-primary/80 mt-1 flex items-center">
             {locationStatus}
          </p>

          <div className="pt-4 space-y-3">
            {isSubmitting && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] text-muted uppercase tracking-widest font-bold">
                  <span>{uploadProgress < 100 ? 'Uploading Assets' : 'Finalizing Listing'}</span>
                  <span>{Math.round(uploadProgress)}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    className="h-full bg-gradient-to-r from-primary to-purple-500"
                  />
                </div>
              </div>
            )}
            
            <button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-[0_0_20px_rgba(99,102,241,0.4)] transition-all flex justify-center items-center"
            >
              Continue to Verification
            </button>
          </div>
        </form>
        ) : (
          <div className="p-6 flex flex-col flex-1">
            <div className="flex items-center space-x-3 mb-6 bg-primary/10 border border-primary/20 p-4 rounded-2xl">
              <ShieldCheck className="text-primary w-8 h-8" />
              <div>
                <h3 className="text-white font-bold">Host Verification Charge</h3>
                <p className="text-xs text-muted">A one-time fee to verify your identity and ensure platform quality.</p>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6">
              <div className="flex justify-between items-end mb-6 pb-6 border-b border-white/10">
                <div>
                  <div className="text-sm text-muted mb-1">Total Due</div>
                  <div className="text-3xl font-bold text-white">{formatPrice(10)}</div>
                </div>
                <div className="text-xs text-muted text-right">
                  Approx. 1300 NPR<br/>One-time fee
                </div>
              </div>

              <div className="mb-6">
                <label className="text-xs font-semibold text-muted uppercase mb-3 block">Select Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  <button 
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2 px-3 rounded-xl border flex flex-col items-center justify-center transition-all ${paymentMethod === 'card' ? 'bg-primary/20 border-primary text-white' : 'bg-white/5 border-white/10 text-muted hover:bg-white/10'}`}
                  >
                    <CreditCard size={18} className="mb-1" />
                    <span className="text-[10px] font-bold">Card</span>
                  </button>
                  <button 
                    type="button"
                    onClick={() => setPaymentMethod('esewa')}
                    className={`py-2 px-3 rounded-xl border flex flex-col items-center justify-center transition-all ${paymentMethod === 'esewa' ? 'bg-[#60bb46]/20 border-[#60bb46] text-white' : 'bg-white/5 border-white/10 text-muted hover:bg-white/10'}`}
                  >
                    <div className="w-5 h-5 flex items-center justify-center mb-1 font-extrabold text-[#60bb46] bg-white rounded-full text-xs">e</div>
                    <span className="text-[10px] font-bold">eSewa</span>
                  </button>
                  <button 
                    type="button"
                    onClick={() => setPaymentMethod('paypal')}
                    className={`py-2 px-3 rounded-xl border flex flex-col items-center justify-center transition-all ${paymentMethod === 'paypal' ? 'bg-[#003087]/40 border-[#0079C1] text-white' : 'bg-white/5 border-white/10 text-muted hover:bg-white/10'}`}
                  >
                    <div className="w-5 h-5 flex items-center justify-center mb-1 font-extrabold text-[#0079C1] text-md italic">P</div>
                    <span className="text-[10px] font-bold">PayPal</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {paymentMethod === 'card' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted uppercase">Card Number</label>
                      <div className="relative">
                        <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                        <input type="text" placeholder="0000 0000 0000 0000" className="w-full bg-black/20 border border-white/10 rounded-xl pl-9 pr-4 py-3 text-sm text-white outline-none focus:border-primary" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-muted uppercase">Expiry</label>
                        <input type="text" placeholder="MM/YY" className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-primary text-center" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-muted uppercase">CVC</label>
                        <input type="text" placeholder="123" className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-primary text-center" />
                      </div>
                    </div>
                  </>
                )}
                {paymentMethod === 'esewa' && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted uppercase">eSewa Mobile / ID</label>
                    <input type="text" placeholder="98XXXXXXXX" className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#60bb46]" />
                  </div>
                )}
                {paymentMethod === 'paypal' && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted uppercase">PayPal Email</label>
                    <input type="email" placeholder="you@example.com" className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#0079C1]" />
                  </div>
                )}
              </div>
            </div>
            
            <div className="mt-auto flex space-x-3">
              <button 
                type="button"
                onClick={() => setShowPayment(false)}
                disabled={isProcessingPayment}
                className="flex-1 py-3 rounded-xl font-semibold text-white bg-white/5 border border-white/10 hover:bg-white/10 transition-colors disabled:opacity-50"
              >
                Back
              </button>
              <button 
                onClick={handleFinalSubmit}
                disabled={isProcessingPayment}
                className="flex-[2] py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-[0_0_20px_rgba(99,102,241,0.4)] transition-all flex justify-center items-center disabled:opacity-50"
              >
                {isProcessingPayment ? <Loader2 className="animate-spin" size={20} /> : `Pay ${formatPrice(10)} & Submit`}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
