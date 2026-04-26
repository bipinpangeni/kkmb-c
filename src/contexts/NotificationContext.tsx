import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { collection, query, where, onSnapshot, limit, orderBy, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';

interface NotificationContextType {
  permission: NotificationPermission;
  requestPermission: () => Promise<void>;
  showNotification: (title: string, options?: NotificationOptions) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' ? Notification.permission : 'default'
  );
  const { user } = useAuth();

  const requestPermission = async () => {
    if (!('Notification' in window)) {
      console.warn('This browser does not support desktop notification');
      return;
    }

    const res = await Notification.requestPermission();
    setPermission(res);
  };

  const showNotification = (title: string, options?: NotificationOptions) => {
    if (permission === 'granted') {
      const notification = new Notification(title, {
        icon: 'https://picsum.photos/seed/aetherstay/100/100',
        badge: 'https://picsum.photos/seed/aether/100/100',
        ...options
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }
  };

  // 24 Hour Upcoming Check-in Reminder (For guests)
  useEffect(() => {
    if (!user || user.role !== 'guest' || permission !== 'granted') return;

    const checkUpcomingBookings = async () => {
      try {
        const q = query(
          collection(db, 'bookings'),
          where('guestId', '==', user.uid),
          where('status', '==', 'confirmed')
        );
        const snapshot = await getDocs(q);
        const now = new Date();

        snapshot.forEach(async (document) => {
          const booking = document.data();
          if (booking.notified24h) return; // Skip if already notified

          // Parse check-in date from "YYYY-MM-DD" and assume a 2 PM check-in time
          const checkInDate = new Date(booking.checkIn);
          checkInDate.setHours(14, 0, 0, 0);

          const timeDiff = checkInDate.getTime() - now.getTime();
          const hoursDiff = timeDiff / (1000 * 60 * 60);

          // If check-in is within the next 24 hours
          if (hoursDiff > 0 && hoursDiff <= 24) {
            showNotification('Upcoming Stay Reminder! ⏰', {
              body: `Your stay at ${booking.propertyName || 'the property'} begins tomorrow! Pack your bags.`,
              tag: `reminder-${document.id}`
            });

            // Mark as notified to prevent duplicate alerts
            await updateDoc(doc(db, 'bookings', document.id), {
              notified24h: true
            });
          }
        });
      } catch (err) {
        console.error("Failed to check upcoming bookings for reminders", err);
      }
    };

    // Run check immediately on load
    checkUpcomingBookings();
    
    // Check every 30 minutes in case they leave the tab open
    const intervalId = setInterval(checkUpcomingBookings, 30 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, [user, permission]);

  // Real-time listener for new bookings (for hosts)
  useEffect(() => {
    if (!user || user.role !== 'host') return;

    // Listen for new bookings where hostId is the current user
    // We only care about bookings created after the session started to avoid spamming old notifications
    const startTimestamp = new Date().toISOString();
    const q = query(
      collection(db, 'bookings'),
      where('hostId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        const booking = change.doc.data();
        if (change.type === 'added' && booking.status === 'pending') {
          // Check if it's new (not a bulk load of old records)
          if (booking.createdAt >= startTimestamp) {
            showNotification('New Booking Request!', {
              body: `You have a new request for one of your properties. Check your dashboard.`,
              tag: `booking-${change.doc.id}`
            });
          }
        } else if (change.type === 'modified' && booking.status === 'cancelled') {
           showNotification('Booking Cancelled', {
            body: `A guest cancelled their booking for ${booking.propertyName || 'your property'}.`,
            tag: `cancelled-${change.doc.id}`
          });
        }
      });
    });

    return () => unsubscribe();
  }, [user, permission]);

  // Real-time listener for booking confirmations (for guests)
  useEffect(() => {
    if (!user || user.role !== 'guest') return;

    const startTimestamp = new Date().toISOString();
    const q = query(
      collection(db, 'bookings'),
      where('guestId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'modified') {
          const booking = change.doc.data();
          if (booking.status === 'confirmed') {
            showNotification('Booking Confirmed! 🎊', {
              body: `Your stay has been confirmed by the host. Get ready!`,
              tag: `confirmed-${change.doc.id}`
            });
          } else if (booking.status === 'cancelled') {
             showNotification('Booking Cancelled', {
              body: `Your booking request was cancelled.`,
              tag: `cancelled-${change.doc.id}`
            });
          }
        }
      });
    });

    return () => unsubscribe();
  }, [user, permission]);

  // Real-time listener for property approvals (for hosts)
  useEffect(() => {
    if (!user || user.role !== 'host') return;

    const startTimestamp = new Date().toISOString();
    const q = query(
      collection(db, 'properties'),
      where('owner_id', '==', user.uid),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'modified') {
          const prop = change.doc.data();
          if (prop.status === 'approved') {
            showNotification('Property Approved! ✨', {
              body: `Your property "${prop.title}" has been approved and is now live.`,
              tag: `approved-${change.doc.id}`
            });
          }
        }
      });
    });

    return () => unsubscribe();
  }, [user, permission]);

  return (
    <NotificationContext.Provider value={{ permission, requestPermission, showNotification }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
