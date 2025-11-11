// src/pages/Home.jsx

import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import toast from 'react-hot-toast';
import PostCard from '../components/PostCard'; 

import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Video from "yet-another-react-lightbox/plugins/video";
import "yet-another-react-lightbox/styles.css";

const isVideoUrl = (url) => {
  if (!url) return false;
  return url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogv');
};

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [lightboxState, setLightboxState] = useState({
    open: false,
    slides: [],
    index: 0,
  });
  
  const [openMenuId, setOpenMenuId] = useState(null);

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

  // --- PERBAIKI FUNGSI FETCH ---
  const fetchPosts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_popular_posts');
      if (error) throw error;
      
      let fetchedPosts = data || [];

      // --- 2. LOGIKA ILUSI DIPERBAIKI ---
      const tempPostJSON = sessionStorage.getItem('tempNewPost');
      
      if (tempPostJSON) {
        const tempPost = JSON.parse(tempPostJSON);
        
        // 1. Buat daftar baru yang SUDAH DIFILTER
        //    (Hapus duplikatnya dari bagian bawah)
        const filteredPosts = fetchedPosts.filter(p => p.id !== tempPost.id);
        
        // 2. Taruh postingan baru (dari storage) di paling atas
        setPosts([tempPost, ...filteredPosts]);
        
        // 3. Hapus dari storage agar tidak muncul lagi saat di-refresh
        sessionStorage.removeItem('tempNewPost');
        
      } else {
        // Jika tidak ada ilusi, tampilkan daftar normal
        setPosts(fetchedPosts); 
      }
      // --- AKHIR PERBAIKAN ---

    } catch (error) {
      toast.error('Error fetching posts: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []); // Hanya berjalan sekali saat load

  // (Sisa file tidak berubah)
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
    setPosts(prevPosts => prevPosts.filter(post => post.id !== deletedPostId));
    toast.success('Postingan dihapus.');
    supabase.from('posts').delete().eq('id', deletedPostId)
      .then(({ error }) => {
        if (error) {
          toast.error('Gagal menghapus postingan: ' + error.message);
          fetchPosts();
        }
      });
  };

  return (
    <>
      <div className="container" onClick={() => setOpenMenuId(null)}>
        <div className="post-feed">
          {loading && <p style={{ margin: '15px' }}>Loading feed...</p>}
          {!loading && posts.length === 0 && (
            <p>Belum ada postingan. Jadilah yang pertama!</p>
          )}
          
          {posts.map((post) => (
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
      </div>

      <Lightbox
        open={lightboxState.open}
        close={() => setLightboxState(prev => ({ ...prev, open: false }))}
        slides={lightboxState.slides}
        index={lightboxState.index}
        plugins={[Zoom, Video]}
        controller={{ closeOnPullDown: true, closeOnBackdropClick: true }}
        zoom={{ maxZoomPixelRatio: 3, doubleClickDelay: 300 }}
      />
    </>
  );
}