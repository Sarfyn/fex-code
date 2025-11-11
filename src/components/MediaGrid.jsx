// src/components/MediaGrid.jsx

import React from 'react';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { optimizeUrl } from '../lib/imageHelper';

// Helper baru untuk cek tipe file
const isVideoUrl = (url) => {
  if (!url) return false;
  return url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogv');
};

export default function MediaGrid({ urls, onImageClick }) {
  if (!urls || urls.length === 0) return null;

  const count = urls.length;
  let displayUrls = urls;
  let overlay = null;

  if (count > 4) {
    displayUrls = urls.slice(0, 4);
    overlay = `+${count - 4}`;
  }
  
  let gridCount = Math.min(count, 5);
  if (count > 4) gridCount = 5;
  if (count === 3) gridCount = 3;

  return (
    <div 
      className="media-grid" 
      data-count={gridCount}
      style={onImageClick ? { cursor: 'pointer' } : {}}
    >
      {displayUrls.map((url, index) => {
        const isVideo = isVideoUrl(url);
        
        if (isVideo) {
          // Jika ini video, render tag <video>
          return (
            <video
              key={index}
              src={url} 
              className="media-grid-image" 
              autoPlay
              muted
              loop
              playsInline
              onClick={() => onImageClick && onImageClick(index)}
              // --- PERBAIKAN PAKSA (INLINE STYLE) ---
              style={{ objectPosition: 'center' }} 
            />
          );
        } else {
          // Jika ini gambar, render LazyLoadImage
          return (
            <LazyLoadImage
              key={index}
              alt={`media ${index + 1}`}
              src={optimizeUrl(url, { width: 600, quality: 80 })}
              wrapperClassName="media-grid-wrapper"
              className="media-grid-image"
              effect="blur"
              onClick={() => onImageClick && onImageClick(index)}
              // --- PERBAIKAN PAKSA (INLINE STYLE) ---
              style={{ objectPosition: 'center' }}
            />
          );
        }
      })}
      {overlay && (
        <div className="media-overlay">{overlay}</div>
      )}
    </div>
  );
}