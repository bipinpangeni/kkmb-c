import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Locate } from 'lucide-react';

// Custom marker icon creator
const createCustomIcon = (price: number, isActive: boolean) => {
  const html = `
    <div class="relative flex items-center justify-center">
      <div class="absolute w-full h-full rounded-full ${isActive ? 'active-marker' : ''}"></div>
      <div class="relative z-10 px-3 py-1.5 rounded-full font-semibold text-sm transition-all duration-300 ${
        isActive 
          ? 'bg-primary text-white shadow-[0_0_20px_rgba(99,102,241,0.8)] scale-110' 
          : 'bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-primary/80 hover:border-primary'
      }">
        $${price}
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-icon',
    iconSize: [60, 30],
    iconAnchor: [30, 15],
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
  properties: any[],
  activeId: number | null, 
  setActiveId: (id: number | null) => void,
  onOpenDetails: (property: any) => void
}) {
  const [center, setCenter] = useState<[number, number]>([34.0522, -118.2437]);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    if (activeId) {
      const prop = properties.find(p => p.id === activeId);
      if (prop) {
        setCenter([prop.lat, prop.lng]);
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
      }
    );
  };

  return (
    <div className="absolute inset-0 z-0 bg-bg">
      <MapContainer 
        center={center} 
        zoom={13} 
        zoomControl={false}
        className="w-full h-full"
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
            position={[prop.lat, prop.lng]}
            icon={createCustomIcon(prop.price, activeId === prop.id)}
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
