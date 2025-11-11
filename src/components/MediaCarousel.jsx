// src/components/MediaCarousel.jsx

import React, { useState, useEffect } from 'react';
import './MediaCarousel.css'; // Pastikan CSS-nya ada

export default function MediaCarousel({ mediaUrls, initialIndex = 0, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  // Efek untuk menangani keyboard (opsional tapi bagus)
useEffect(() => {
  const showNavigationArrows = mediaUrls.length > 1;
  if (!showNavigationArrows) return; // ⬅️ jangan pasang listener kalau cuma 1

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      goToPrevious();
    } else if (e.key === 'ArrowRight') {
      goToNext();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => {
    window.removeEventListener('keydown', handleKeyDown);
  };
}, [mediaUrls.length, onClose]); // ⬅️ hapus currentIndex dari deps agar listener tidak recreate tiap slide


const goToPrevious = () => {
  if (mediaUrls.length <= 1) return;    // ⬅️ tambahkan
  setCurrentIndex((prevIndex) =>
    prevIndex === 0 ? mediaUrls.length - 1 : prevIndex - 1
  );
};

const goToNext = () => {
  if (mediaUrls.length <= 1) return;    // ⬅️ tambahkan
  setCurrentIndex((prevIndex) =>
    prevIndex === mediaUrls.length - 1 ? 0 : prevIndex + 1
  );
};


  // Mendapatkan URL media saat ini
  const currentMedia = mediaUrls[currentIndex];

  // Mendeteksi tipe media (sederhana: cek ekstensi)
  const isVideo = currentMedia && (currentMedia.endsWith('.mp4') || currentMedia.endsWith('.webm') || currentMedia.endsWith('.ogg'));

  // --- LOGIKA PERBAIKAN DI SINI ---
  // Tentukan apakah panah navigasi harus ditampilkan
  const showNavigationArrows = mediaUrls.length > 1; 
  // --- AKHIR LOGIKA PERBAIKAN ---

  return (
    <div className="media-carousel-overlay" onClick={onClose}>
      <div className="media-carousel-content" onClick={(e) => e.stopPropagation()}>
        {/* Tombol Close (X) */}
        <button className="carousel-close-btn" onClick={onClose}>&times;</button>

        {/* --- KONDISIONAL RENDER UNTUK PANAH --- */}
        {showNavigationArrows && (
          <button className="carousel-nav-btn prev" onClick={goToPrevious}>
            &lt;
          </button>
        )}
        
        {showNavigationArrows && (
          <button className="carousel-nav-btn next" onClick={goToNext}>
            &gt;
          </button>
        )}
        {/* --- AKHIR KONDISIONAL RENDER --- */}

        <div className="carousel-media-display">
          {isVideo ? (
            <video controls autoPlay src={currentMedia} className="carousel-media" />
          ) : (
            <img src={currentMedia} alt={`Media ${currentIndex + 1}`} className="carousel-media" />
          )}
        </div>
      </div>
    </div>
  );
}