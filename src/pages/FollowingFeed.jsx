// src/pages/FollowingFeed.jsx

import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import PostCard from '../components/PostCard'; 
import { Link } from 'react-router-dom'; // <-- PASTIKAN Link DIIMPOR

import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Video from "yet-another-react-lightbox/plugins/video";
import "yet-another-react-lightbox/styles.css";

const isVideoUrl = (url) => {
  if (!url) return false;
  return url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogv');
};

export default function FollowingFeed() {
  const { user } = useAuth(); // Kita perlu tahu siapa yang sedang login
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [lightboxState, setLightboxState] = useState({
    open: false,
    slides: [],
    index: 0,
  });
  
  const [openMenuId, setOpenMenuId] = useState(null);

  // (useEffect untuk menutup menu kebab, disalin dari Home.jsx)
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

  // (Logika fetchFollowingPosts tidak berubah)
  const fetchFollowingPosts = async () => {
    if (!user) {
      setLoading(false);
      return; 
    }
    setLoading(true);
    try {
      const { data: followData, error: followError } = await supabase
        .from('followers')
        .select('following_id')
        .eq('follower_id', user.id);
      if (followError) throw followError;
      const followingIds = followData.map(f => f.following_id);
      if (followingIds.length === 0) {
        setPosts([]); 
        setLoading(false);
        return;
      }
      const { data, error } = await supabase
        .from('posts')
        .select(`*, user_id, profiles!user_id ( username, avatar_url ), post_likes (count), comments (count)`)
        .in('user_id', followingIds) 
        .order('created_at', { ascending: false }); 
      if (error) throw error;
      setPosts(data || []);
    } catch (error) {
      toast.error('Error fetching posts: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowingPosts();
  }, [user]); 

  // (Fungsi openLightbox dan handlePostDeleted tidak berubah)
  const openLightbox = (post, index) => { /* ... */ };
  const handlePostDeleted = (deletedPostId) => { /* ... */ };

  return (
    <>
      <div className="container" onClick={() => setOpenMenuId(null)}>
        <h1 className="margin-kiri bold">Mengikuti</h1>
        
        <div className="post-feed">
          {loading && <p style={{ margin: '15px' }}>Memuat feed...</p>}
          
          {/* --- PERBARUI LINK DI SINI --- */}
          {!loading && !user && (
            <p style={{ margin: '15px' }}>Anda harus <Link to="/login">login</Link> untuk melihat feed ini.</p>
          )}
          {/* --- AKHIR PERUBAHAN --- */}

          {!loading && user && posts.length === 0 && (
            <p style={{ margin: '15px' }}>Feed Anda kosong. <Link to="/explore">Ikuti beberapa akun</Link> untuk melihat postingan mereka di sini.</p>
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