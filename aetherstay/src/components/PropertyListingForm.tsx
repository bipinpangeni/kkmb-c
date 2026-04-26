import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Loader2, MapPin } from 'lucide-react';
import { auth, db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';

export default function PropertyListingForm({ onClose }: { onClose: () => void }) {
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    location: '',
    image: '',
    lat: '',
    lng: '',
    type: 'trending',
    description: '',
    guests: '2',
    bedrooms: '1',
    bathrooms: '1',
  });
  const [amenities, setAmenities] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [locationStatus, setLocationStatus] = useState('Detecting location...');

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            lat: position.coords.latitude.toString(),
            lng: position.coords.longitude.toString()
          }));
          setLocationStatus('📍 Location detected automatically');
        },
        (error) => {
          console.error("Error getting location:", error);
          setLocationStatus('⚠️ Could not detect location. Defaulting to city center.');
          setFormData(prev => ({
            ...prev,
            lat: '34.0522',
            lng: '-118.2437'
          }));
        }
      );
    } else {
      setLocationStatus('⚠️ Geolocation not supported');
      setFormData(prev => ({
        ...prev,
        lat: '34.0522',
        lng: '-118.2437'
      }));
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const toggleAmenity = (amenity: string) => {
    setAmenities(prev => 
      prev.includes(amenity) ? prev.filter(a => a !== amenity) : [...prev, amenity]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      await addDoc(collection(db, 'properties'), {
        name: formData.name,
        price: Number(formData.price),
        rating: 5.0, // Default rating for new properties
        location: formData.location,
        image: formData.image,
        lat: Number(formData.lat),
        lng: Number(formData.lng),
        type: formData.type,
        description: formData.description,
        guests: Number(formData.guests),
        bedrooms: Number(formData.bedrooms),
        bathrooms: Number(formData.bathrooms),
        amenities: amenities,
        hostId: auth.currentUser?.uid || 'unknown'
      });
      onClose();
    } catch (err: any) {
      console.error("Error adding property: ", err);
      setError(err.message || "Failed to add property. Make sure you have host permissions.");
    } finally {
      setIsSubmitting(false);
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
          <h2 className="text-xl font-bold text-white">List New Property</h2>
          <button onClick={onClose} className="text-muted hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4 hide-scrollbar">
          {error && (
            <div className="p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-200 text-sm">
              {error}
            </div>
          )}
          
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted uppercase tracking-wider">Property Name</label>
            <input required type="text" name="name" value={formData.name} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="e.g. Neon Loft" />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted uppercase tracking-wider">Description</label>
            <textarea required name="description" value={formData.description} onChange={handleChange as any} rows={3} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors resize-none" placeholder="Describe your property..."></textarea>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Price per night ($)</label>
              <input required type="number" name="price" value={formData.price} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="e.g. 350" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Category</label>
              <select name="type" value={formData.type} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors appearance-none">
                <option value="trending" className="bg-[#0F172A]">Trending</option>
                <option value="premium" className="bg-[#0F172A]">Premium</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Max Guests</label>
              <input required type="number" min="1" name="guests" value={formData.guests} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Bedrooms</label>
              <input required type="number" min="0" name="bedrooms" value={formData.bedrooms} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted uppercase tracking-wider">Bathrooms</label>
              <input required type="number" min="0" step="0.5" name="bathrooms" value={formData.bathrooms} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted uppercase tracking-wider">Amenities</label>
            <div className="grid grid-cols-2 gap-2">
              {['WiFi', 'Pool', 'Kitchen', 'AC', 'Parking', 'Gym'].map(amenity => (
                <label key={amenity} className="flex items-center space-x-2 cursor-pointer p-2 rounded-lg hover:bg-white/5 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={amenities.includes(amenity)}
                    onChange={() => toggleAmenity(amenity)}
                    className="w-4 h-4 rounded border-white/20 bg-white/5 text-primary focus:ring-primary focus:ring-offset-bg"
                  />
                  <span className="text-sm text-white/80">{amenity}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted uppercase tracking-wider">Location (Text)</label>
            <input required type="text" name="location" value={formData.location} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="e.g. Downtown LA" />
            <p className="text-xs text-primary/80 mt-1 flex items-center">
              {locationStatus}
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted uppercase tracking-wider">Image URL</label>
            <input required type="url" name="image" value={formData.image} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary transition-colors" placeholder="https://images.unsplash.com/..." />
          </div>

          <div className="pt-4">
            <button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-[0_0_20px_rgba(99,102,241,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
            >
              {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'List Property'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
