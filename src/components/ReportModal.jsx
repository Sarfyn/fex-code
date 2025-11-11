// src/components/ReportModal.jsx

import React, { useState } from 'react';
import toast from 'react-hot-toast';

export default function ReportModal({ isOpen, onClose, commentId, postId, reporterId }) {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Ambil kunci Anda dari .env
  const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append('access_key', accessKey);
    formData.append('subject', `Laporan Komentar Baru (ID: ${commentId})`);
    formData.append('reason', reason);
    formData.append('comment_id', commentId);
    formData.append('post_id', postId);
    formData.append('reporter_id', reporterId);

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (data.success) {
        toast.success('Laporan Anda telah terkirim!');
        setReason('');
        onClose();
      } else {
        throw new Error(data.message || 'Gagal mengirim laporan.');
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content report-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Laporkan Komentar</h3>
        <p>Beri tahu kami mengapa Anda melaporkan komentar ini:</p>
        
        <form onSubmit={handleSubmit}>
          <textarea
            className="form-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Alasan Anda..."
            required
          />
          
          <div className="modal-buttons">
            <button 
              className="form-button secondary" 
              style={{ width: '100%' }}
              type="button"
              onClick={onClose}
            >
              Batal
            </button>
            <button 
              className="form-button"
              style={{ width: '100%', background: 'var(--color-accent)' }}
              type="submit"
              disabled={loading}
            >
              {loading ? 'Mengirim...' : 'Kirim Laporan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}