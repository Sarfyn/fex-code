// src/components/FollowListModal.jsx

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { optimizeUrl } from '../lib/imageHelper';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';

/**
 * Komponen Card internal, mirip UserCard tapi lebih simpel untuk
 * daftar di modal.
 */
function FollowUserCard({ profile, onCardClick }) {
  // Jika karena alasan tertentu profil masih null, jangan render
  if (!profile) {
    return null; 
  }

  return (
    // Tautkan seluruh card ke halaman profil pengguna
    <Link 
      to={`/user/${profile.id}`} 
      className="user-list-card-link" 
      onClick={onCardClick} // Menutup modal saat diklik
    >
      <div className="user-list-card" style={{ borderRadius: 0, border: 'none' }}>
        <LazyLoadImage
          src={optimizeUrl(profile.avatar_url, { width: 120 })}
          alt={`${profile.username || 'User'}'s avatar`}
          effect="blur"
          className="user-list-avatar"
        />
        <div className="user-list-info">
          <h4 className="user-list-username">{profile.username || 'Anonymous'}</h4>
          <p className="user-list-bio profile-bio" style={{ whiteSpace: 'pre-wrap' }}>
            {profile.bio || 'Tidak ada bio.'}
          </p>
        </div>
      </div>
    </Link>
  );
}


export default function FollowListModal({ isOpen, onClose, userId, mode }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);

  const title = mode === 'followers' ? 'Pengikut' : 'Mengikuti';

  useEffect(() => {
    if (!isOpen || !userId || !mode) {
      setList([]); // Reset list saat ditutup
      return;
    }

    const fetchList = async () => {
      setLoading(true);
      try {
        let query;
        if (mode === 'followers') {
          // Ambil semua profil yang MENGIKUTI userId
          query = supabase
            .from('followers')
            .select('profiles:follower_id (id, username, avatar_url, bio)') // <-- Ubah cara select
            .eq('following_id', userId);
        } else {
          // Ambil semua profil yang DI-IKUTI oleh userId
          query = supabase
            .from('followers')
            .select('profiles:following_id (id, username, avatar_url, bio)') // <-- Ubah cara select
            .eq('follower_id', userId);
        }

        const { data, error } = await query;
        if (error) throw error;
        
        // --- PERBAIKAN UTAMA DI SINI ---
        // 1. Ambil data profil dari 'profiles'
        // 2. Filter(Boolean) akan menghapus semua entri 'null'
        const validProfiles = data
          .map(item => item.profiles)
          .filter(Boolean); 
        
        setList(validProfiles);
        // --- AKHIR PERBAIKAN ---

      } catch (error) {
        toast.error(`Gagal memuat daftar: ${error.message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchList();
  }, [isOpen, userId, mode]);

  if (!isOpen) return null;

  return (
    <div className="follow-modal-overlay" onClick={onClose}>
      <div className="follow-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="follow-modal-header">
          <h3>{title}</h3>
          <button onClick={onClose} className="icon-btn">
            <X />
          </button>
        </div>
        
        <div className="follow-modal-body">
          {loading && <p style={{ padding: '1rem' }}>Memuat...</p>}
          
          {!loading && list.length === 0 && (
            <p style={{ padding: '1rem' }}>
              {mode === 'followers' ? 'Tidak memiliki pengikut.' : 'Tidak mengikuti siapa pun.'}
            </p>
          )}

          {!loading && (
            // Kita gunakan ulang style dari .user-list-container
            <div className="user-list-container" style={{ gap: 0, padding: 0 }}>
              {list.map(profile => (
                <FollowUserCard 
                  key={profile.id} 
                  profile={profile} 
                  onCardClick={onClose} // Kirim props onClose
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}