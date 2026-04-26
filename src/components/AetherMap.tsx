import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Locate } from 'lucide-react';
import { Property } from '../types';

// Custom marker icon creator
const hotelIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>`;

const createCustomIcon = (isActive: boolean) => {
  const html = `
    <div class="relative flex items-center justify-center">
      <div class="absolute w-full h-full rounded-full ${isActive ? 'active-marker' : ''}"></div>
      <div class="relative z-10 p-2.5 rounded-full shadow-lg transition-all duration-300 ${
        isActive 
          ? 'bg-primary text-white shadow-[0_0_20px_rgba(99,102,241,0.8)] scale-125' 
          : 'bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-primary/80 hover:border-primary'
      }">
        ${hotelIconSvg}
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
};

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true, duration: 1 });
  }, [center, map]);
  
  useEffect(() => {
    // Force a resize event after a short delay to ensure tiles load correctly
    // This fixes the "gray map" or late loading issue when the container size isn't initially known
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100);
    return () => clearTimeout(timer);
  }, [map]);
  
  return null;
}

export default function AetherMap({ 
  properties,
  activeId, 
  setActiveId,
  onOpenDetails
}: { 
  properties: Property[],
  activeId: string | null, 
  setActiveId: (id: string | null) => void,
  onOpenDetails: (property: Property) => void
}) {
  const [center, setCenter] = useState<[number, number]>([34.0522, -118.2437]);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    if (activeId) {
      const prop = properties.find(p => p.id === activeId);
      if (prop) {
        setCenter([prop.latitude, prop.longitude]);
      }
    }
  }, [activeId]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCenter([latitude, longitude]);
        setUserLocation([latitude, longitude]);
        setIsLocating(false);
      },
      (error) => {
        console.error("Error locating:", error);
        setIsLocating(false);
      },
      { timeout: 5000, enableHighAccuracy: false } // Avoid hanging
    );
  };

  return (
    <div className="absolute inset-0 z-0 bg-bg">
      <MapContainer 
        center={center} 
        zoom={13} 
        zoomControl={false}
        className="w-full h-full"
        preferCanvas={true} // Performance optimization for many markers
      >
        {/* Dark theme tiles - CartoDB Dark Matter */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          keepBuffer={4}
          updateWhenIdle={false}
          updateWhenZooming={false}
        />
        
        <MapUpdater center={center} />

        {userLocation && (
          <Marker 
            position={userLocation}
            icon={L.divIcon({
              html: `<div class="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-[0_0_15px_rgba(59,130,246,0.8)]"></div>`,
              className: 'user-location-marker',
              iconSize: [16, 16],
              iconAnchor: [8, 8]
            })}
          />
        )}

        {properties.map(prop => (
          <Marker 
            key={prop.id} 
            position={[prop.latitude, prop.longitude]}
            icon={createCustomIcon(activeId === prop.id)}
            eventHandlers={{
              click: () => {
                setActiveId(prop.id);
                onOpenDetails(prop);
              }
            }}
          />
        ))}
      </MapContainer>
      
      {/* Vignette overlay for depth */}
      <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(15,23,42,0.8)] z-[1000]"></div>

      {/* Locate Me Button */}
      <button 
        onClick={handleLocateMe}
        className="absolute top-32 right-6 z-[1001] w-12 h-12 rounded-full glass-panel flex items-center justify-center text-white hover:bg-white/10 transition-colors shadow-lg"
        title="Locate Me"
      >
        <Locate size={20} className={isLocating ? "animate-pulse text-primary" : ""} />
      </button>
    </div>
  );
}
