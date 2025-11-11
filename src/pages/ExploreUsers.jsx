// src/pages/ExploreUsers.jsx

import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Link } from 'react-router-dom';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { optimizeUrl } from '../lib/imageHelper';
import toast from 'react-hot-toast';

/**
 * Komponen Card internal untuk menampilkan satu profil pengguna.
 * (Tidak berubah)
 */
function UserCard({ profile }) {
  return (
    // Tautkan seluruh card ke halaman profil pengguna
    <Link to={`/user/${profile.id}`} className="user-list-card-link">
      <div className="user-list-card">
        <LazyLoadImage
          src={optimizeUrl(profile.avatar_url, { width: 120 })}
          alt={`${profile.username || 'User'}'s avatar`}
          effect="blur"
          className="user-list-avatar"
        />
        <div className="user-list-info">
          <h4 className="user-list-username">{profile.username || 'Anonymous'}</h4>
          <p className="user-list-bio profile-bio">{profile.bio || 'Tidak ada bio.'}</p>
          
          {/* PERUBAHAN: Tampilkan jumlah follower */}
          <span className="user-list-followers">
            {profile.follower_count} Pengikut
          </span>
          {/* AKHIR PERUBAHAN */}

        </div>
      </div>
    </Link>
  );
}

/**
 * Halaman Utama Explore Users
 */
export default function ExploreUsers() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfiles = async () => {
      setLoading(true);
      try {
        // Panggil fungsi RPC yang sudah kita buat sebelumnya
        const { data, error } = await supabase.rpc('get_users_by_followers');
        
        if (error) throw error;
        setProfiles(data || []);
      } catch (error) {
        toast.error('Gagal memuat daftar pengguna: ' + error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProfiles();
  }, []);

  return (
    <div className="container">
      {/* Judul halaman */}
      <h1 className="margin-kiri bold">Explore Pengguna</h1>
      <p className="margin-kiri" style={{ marginTop: '-1.5rem', fontSize: '1rem', color: 'var(--color-text-subtle)' }}>
        Diurutkan berdasarkan jumlah pengikut terbanyak.
      </p>
      
      {loading && <p style={{ padding: '1rem' }}>Memuat pengguna...</p>}
      
      {!loading && profiles.length === 0 && (
        <p style={{ padding: '1rem' }}>Belum ada pengguna yang terdaftar.</p>
      )}
      
      {/* Container untuk daftar card */}
      <div className="user-list-container">
        {profiles.map(profile => (
          // Gunakan komponen UserCard yang diimpor
          <UserCard key={profile.id} profile={profile} />
        ))}
      </div>
    </div>
  );
}