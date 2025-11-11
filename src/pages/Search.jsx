// src/pages/Search.jsx

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import toast from 'react-hot-toast';

// Impor kedua jenis card
import PostCard from '../components/PostCard'; 
import UserCard from '../components/UserCard.jsx';

// Impor untuk Lightbox (untuk PostCard)
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Video from "yet-another-react-lightbox/plugins/video";
import "yet-another-react-lightbox/styles.css";

const isVideoUrl = (url) => {
  if (!url) return false;
  return url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogv');
};

export default function Search() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q');

  // State untuk tab
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' or 'users'
  
  // State untuk hasil
  const [postResults, setPostResults] = useState([]);
  const [userResults, setUserResults] = useState([]);
  const [loading, setLoading] = useState(false);

  // State untuk Kebab Menu (PostCard)
  const [openMenuId, setOpenMenuId] = useState(null);
  
  // State untuk Lightbox (PostCard)
  const [lightboxState, setLightboxState] = useState({
    open: false,
    slides: [],
    index: 0,
  });
  
  // Listener untuk menutup menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openMenuId && !event.target.closest('.card-kebab-container')) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openMenuId]);

  // Efek untuk menjalankan pencarian saat 'query' ATAU 'activeTab' berubah
  useEffect(() => {
    const performSearch = async () => {
      if (!query) {
        setPostResults([]);
        setUserResults([]);
        return;
      }

      setLoading(true);
      try {
        if (activeTab === 'posts') {
          // 1. Cari Postingan
          const { data, error } = await supabase.rpc('search_posts', {
            search_term: query 
          });
          if (error) throw error;
          setPostResults(data || []);
        } else {
          // 2. Cari Pengguna
          const { data, error } = await supabase.rpc('search_users', {
            search_term: query 
          });
          if (error) throw error;
          setUserResults(data || []);
        }
      } catch (error) {
        toast.error('Gagal melakukan pencarian: ' + error.message);
      } finally {
        setLoading(false);
      }
    };

    performSearch();
  }, [query, activeTab]);

  // (Fungsi-fungsi handler tidak berubah)
  const openLightbox = (post, index) => {
    const slides = post.media_urls.map(url => {
      if (isVideoUrl(url)) {
        return { type: 'video', sources: [{ src: url, type: 'video/mp4' }], width: 1080, height: 1920 };
      }
      return { src: url };
    });
    setLightboxState({ open: true, slides: slides, index: index });
  };
  
  const handlePostDeleted = (deletedPostId) => {
    setPostResults(prevResults => prevResults.filter(post => post.id !== deletedPostId));
    toast.success('Postingan dihapus.');
  };
  
  return (
    <>
      <div onClick={() => setOpenMenuId(null)}>
        
        {/* Judul akan dibatasi oleh .container */}
        <div className="container">
           <h1 className="margin-kiri bold">
            {query ? `Hasil untuk "${query}"` : "Mulai mencari"}
          </h1>
        </div>

        {/* Tab akan full-width */}
        <div className="profile-tab-nav" style={{ marginTop: 0, borderTop: '1px solid var(--color-border)' }}>
          <button 
            className={`profile-tab-item ${activeTab === 'posts' ? 'active' : ''}`}
            onClick={() => setActiveTab('posts')}
          >
            Postingan
          </button>
          <button 
            className={`profile-tab-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Pengguna
          </button>
        </div>

        {/* --- PERBAIKAN DI SINI --- */}
        {/* Kita buat satu div pembungkus BARU untuk hasil, 
            dan kita beri class .container agar lebarnya 600px */}
        <div className="container"> 
          {loading && <p style={{ padding: '1rem' }}>Mencari...</p>}
          
          {!loading && !query && (
            <p style={{ padding: '1rem' }}>Masukkan kata kunci di search bar di atas.</p>
          )}
          
          {/* Tampilan Hasil Postingan */}
          {activeTab === 'posts' && !loading && (
            <div className="post-feed">
              {query && postResults.length === 0 && (
                <p style={{ padding: '1rem' }}>Tidak ada postingan yang cocok.</p>
              )}
              {postResults.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  openMenuId={openMenuId}
                  setOpenMenuId={setOpenMenuId}
                  onDeleteSuccess={handlePostDeleted}
                  onImageClick={(index) => openLightbox(post, index)}
                />
              ))}
            </div>
          )}
          
          {/* Tampilan Hasil Pengguna */}
          {activeTab === 'users' && !loading && (
            <div className="user-list-container" style={{ paddingTop: '1rem' }}>
              {query && userResults.length === 0 && (
                <p style={{ padding: '1rem' }}>Tidak ada pengguna yang cocok.</p>
              )}
              {userResults.map((profile) => (
                <UserCard key={profile.id} profile={profile} />
              ))}
            </div>
          )}
        </div>
        {/* --- AKHIR PERBAIKAN --- */}

      </div>

      <Lightbox
        open={lightboxState.open}
        close={() => setLightboxState(prev => ({ ...prev, open: false }))}
        slides={lightboxState.slides}
        index={lightboxState.index}
        plugins={[Zoom, Video]}
      />
    </>
  );
}