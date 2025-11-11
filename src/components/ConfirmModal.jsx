// src/components/ConfirmModal.jsx

import React from 'react';

// Ini adalah komponen modal kustom kita
export default function ConfirmModal({ isOpen, onCancel, onConfirm, title, message }) {
  if (!isOpen) return null;

  return (
    // Overlay (latar belakang gelap)
    <div className="modal-overlay" onClick={onCancel}>
      {/* Konten Modal (kotak putih) */}
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3>{title || 'Konfirmasi'}</h3>
        <p>{message || 'Apakah Anda yakin?'}</p>
        
        <div className="modal-buttons">
          {/* Tombol Batal */}
          <button 
            className="form-button secondary" 
            style={{ width: '100%' }}
            onClick={onCancel}
          >
            Batal
          </button>
          
          {/* Tombol Hapus (Merah) */}
          <button 
            className="modal-button-delete"
            onClick={() => {
              onConfirm();
              onCancel(); // Tutup modal setelah dikonfirmasi
            }}
          >
            Ya, Hapus
          </button>
        </div>
      </div>
    </div>
  );
}