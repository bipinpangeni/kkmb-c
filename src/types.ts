export interface Room {
  id: string;
  name: string; // e.g., 'Deluxe Ocean View'
  price_per_night: number;
  capacity: number;
  description: string;
}

export interface Property {
  id: string;
  title: string; 
  description?: string;
  price_per_night: number; // Base price or "Starting from"
  latitude: number;
  longitude: number;
  location_text: string;
  status: 'pending' | 'approved' | 'rejected';
  owner_id: string;
  images: string[];
  type?: 'trending' | 'premium' | 'beachside' | 'mountain' | 'modern';
  rooms?: Room[]; // Optional for backwards compatibility
  createdAt?: string;
}

export interface Review {
  id: string;
  propertyId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface User {

  uid: string;
  displayName: string | null;
  email: string | null;
  role: 'guest' | 'host' | 'admin';
}

export interface Booking {
  id: string;
  guestId: string;
  propertyId: string;
  propertyName: string;
  propertyImage?: string;
  checkIn: string;
  checkOut: string;
  price: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: string;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  hostId: string;
}
