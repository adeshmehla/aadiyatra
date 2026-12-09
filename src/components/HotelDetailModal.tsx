import React, { useState, useEffect } from 'react';
import { HotelItem, RoomOption } from '../data/hotels';
import { PhotoLightbox } from './PhotoLightbox';

interface HotelDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  hotel: HotelItem | null;
  selectedRoomId: string;
  onSelectRoom: (roomId: string) => void;
  currentMealPlanName: string;
}

export const HotelDetailModal: React.FC<HotelDetailModalProps> = ({
  isOpen,
  onClose,
  hotel,
  selectedRoomId,
  onSelectRoom,
  currentMealPlanName,
}) => {
  const [activeTab, setActiveTab] = useState<'room' | 'bathroom' | 'balcony' | 'exterior' | 'common'>('room');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen || !hotel) return null;

  const currentRoom: RoomOption =
    hotel.rooms.find(r => r.id === selectedRoomId) || hotel.rooms[0];

  const galleryImages = hotel.images.map((img, i) => ({
    url: img,
    caption: `${hotel.name} · View ${i + 1}`,
    alt: `${hotel.name} Photo ${i + 1}`,
  }));

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hotel-modal-title"
      >
        {/* Backdrop click to close */}
        <div className="absolute inset-0" onClick={onClose} />

        {/* Side Drawer Container (Desktop: w-[620px] max-w-full; Mobile: full screen) */}
        <div className="relative w-full md:w-[620px] h-full bg-white shadow-2xl flex flex-col z-10 overflow-hidden animate-slide-left">
          
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-line-soft shrink-0 bg-white">
            <div>
              <span className="text-xs font-bold text-accent uppercase tracking-wider">
                {hotel.categoryTierLabel} · {hotel.location}
              </span>
              <h2 id="hotel-modal-title" className="text-xl font-bold text-text leading-tight mt-0.5">
                {hotel.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-surface hover:bg-line-soft flex items-center justify-center text-text transition-colors cursor-pointer"
              aria-label="Close stay category details"
            >
              ✕
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="p-3.5 rounded-input bg-accent/5 border border-accent/20 text-xs text-text leading-relaxed">
              <strong className="font-bold text-accent block mb-0.5">
                Partner Category Guarantee &amp; Confirmed Hotel PDF
              </strong>
              {hotel.partnerPoolSummary} Exact confirmed hotel names and property addresses are shared inside your final <strong>Itinerary PDF</strong> upon booking confirmation.
            </div>
            
            {/* Gallery Preview with Tabs */}
            <div>
              <div className="flex items-center gap-2 border-b border-line-soft pb-2 mb-3 text-xs font-bold uppercase tracking-wider overflow-x-auto no-scrollbar">
                {[
                  { id: 'room', label: 'Room' },
                  { id: 'bathroom', label: 'Bathroom' },
                  { id: 'balcony', label: 'Balcony & View' },
                  { id: 'exterior', label: 'Exterior' },
                  { id: 'common', label: 'Common Areas' },
                ].map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as any)}
                    className={`pb-1 px-2.5 transition-colors cursor-pointer relative ${
                      activeTab === t.id ? 'text-accent font-bold' : 'text-text-2 hover:text-text'
                    }`}
                  >
                    {t.label}
                    {activeTab === t.id && (
                      <span className="absolute bottom-0 inset-x-0 h-0.5 bg-accent rounded-full" />
                    )}
                  </button>
                ))}
              </div>

              {/* Main Photo Showcase */}
              <div
                onClick={() => {
                  setLightboxIndex(0);
                  setLightboxOpen(true);
                }}
                className="relative aspect-[16/10] rounded-card overflow-hidden bg-surface cursor-pointer group"
              >
                <img
                  src={hotel.images[0] || '/images/hero-image.jpg'}
                  alt={hotel.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-sm font-semibold">
                  Click to view full screen
                </div>
                <span className="absolute bottom-3 right-3 px-3 py-1 rounded-pill bg-black/60 backdrop-blur-sm text-white text-xs font-semibold">
                  {hotel.images.length} photos
                </span>
              </div>
            </div>

            {/* Room Category Switcher (Available Rooms) */}
            <div className="border border-line-soft rounded-card p-4 bg-surface/50 space-y-3">
              <h3 className="text-sm font-bold text-text uppercase tracking-wider">
                Select Room Category
              </h3>
              <div className="space-y-2">
                {hotel.rooms.map(room => {
                  const isSelected = room.id === currentRoom.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => onSelectRoom(room.id)}
                      className={`w-full p-3.5 rounded-input text-left transition-all border flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'border-accent bg-accent-soft ring-1 ring-accent'
                          : 'border-line bg-white hover:border-text-3'
                      }`}
                    >
                      <div>
                        <p className={`text-base font-bold ${isSelected ? 'text-accent' : 'text-text'}`}>
                          {room.name}
                        </p>
                        <p className="text-xs text-text-2 mt-0.5">
                          {room.bed} · {room.view} · {room.size}
                        </p>
                      </div>

                      <div className="text-right shrink-0 ml-3">
                        <span className={`block text-xs font-bold ${isSelected ? 'text-accent' : 'text-text-2'}`}>
                          {room.priceDiffPerPerson === 0 ? 'Included' : `+₹${room.priceDiffPerPerson.toLocaleString('en-IN')} / person`}
                        </span>
                        {isSelected && (
                          <span className="inline-block mt-0.5 text-xs text-accent font-extrabold">
                            ✓ Active Room
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Key Room Specifications */}
            <div>
              <h3 className="text-sm font-bold text-text uppercase tracking-wider mb-3">
                Room Highlights: {currentRoom.name}
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-input bg-surface border border-line-soft">
                  <span className="block text-xs text-text-2">Bed Configuration</span>
                  <strong className="text-text font-semibold">{currentRoom.bed}</strong>
                </div>
                <div className="p-3 rounded-input bg-surface border border-line-soft">
                  <span className="block text-xs text-text-2">Room Size</span>
                  <strong className="text-text font-semibold">{currentRoom.size}</strong>
                </div>
                <div className="p-3 rounded-input bg-surface border border-line-soft">
                  <span className="block text-xs text-text-2">View</span>
                  <strong className="text-text font-semibold">{currentRoom.view}</strong>
                </div>
                <div className="p-3 rounded-input bg-surface border border-line-soft">
                  <span className="block text-xs text-text-2">Maximum Occupancy</span>
                  <strong className="text-text font-semibold">{currentRoom.maxOccupancy}</strong>
                </div>
              </div>
            </div>

            {/* Bathroom & Amenities */}
            <div>
              <h3 className="text-sm font-bold text-text uppercase tracking-wider mb-2">
                Bathroom
              </h3>
              <p className="text-sm text-text-2 mb-4 leading-relaxed">
                {currentRoom.bathroom}
              </p>

              <h3 className="text-sm font-bold text-text uppercase tracking-wider mb-3">
                Included Amenities
              </h3>
              <div className="grid grid-cols-2 gap-2 text-sm text-text">
                {[...hotel.amenities, ...currentRoom.amenities].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-accent font-bold">✓</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Meal Plan & Policies */}
            <div className="p-4 rounded-card bg-surface border border-line-soft space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-text-2">Included Meal Plan:</span>
                <strong className="text-text">{currentMealPlanName}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-2">Check-in / Check-out:</span>
                <strong className="text-text">{hotel.checkIn} / {hotel.checkOut}</strong>
              </div>
              <p className="text-xs text-text-3 pt-2 border-t border-line-soft">
                {hotel.description}
              </p>
            </div>

          </div>

          {/* Footer Action */}
          <div className="p-4 border-t border-line-soft shrink-0 bg-white flex items-center justify-between gap-4">
            <div>
              <span className="text-xs text-text-2 block">Room Choice</span>
              <strong className="text-base text-text">{currentRoom.name}</strong>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-6 min-h-[52px] h-[52px] rounded-btn bg-accent text-white text-base font-semibold hover:bg-accent-hover transition-colors shadow-sh-1 cursor-pointer"
            >
              Confirm Selection
            </button>
          </div>

        </div>
      </div>

      {/* Lightbox for Hotel Photos */}
      <PhotoLightbox
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        images={galleryImages}
        initialIndex={lightboxIndex}
      />
    </>
  );
};
