// src/pages/UserProfile.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

// Komponen
import PostCard from '../components/PostCard';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import FollowListModal from '../components/FollowListModal.jsx'; // <-- Impor Modal

// Helper & Ikon
import { optimizeUrl } from '../lib/imageHelper';
import { Calendar } from 'lucide-react';

export default function UserProfile() {
  const { id: userId } = useParams();
  const { user } = useAuth();
  const currentUserId = user?.id; 
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loadingFollow, setLoadingFollow] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSlides, setLightboxSlides] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [activeTab, setActiveTab] = useState('posts'); 

  // State baru untuk modal
  const [modalState, setModalState] = useState({ isOpen: false, mode: null, modalUserId: null });

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openMenuId && !event.target.closest('.kebab-container, .card-kebab-container')) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openMenuId]);

  // Fungsi Fetch Utama (Sudah termasuk 'created_at')
  const fetchProfileData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);

    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('username, avatar_url, banner_url, bio, created_at')
        .eq('id', userId)
        .single();
        
      if (profileError) throw profileError;
      setProfile(profileData);
      
      const avatarSrc = profileData.avatar_url || 'https://i.pravatar.cc/100';
      setLightboxSlides([{ src: avatarSrc }]);

      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select(`*, user_id, profiles!user_id ( username, avatar_url ), post_likes (count), comments (count)`)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (postsError) throw postsError;
      setPosts(postsData);

      const { count: followers } = await supabase
        .from('followers').select('*', { count: 'exact', head: true }).eq('following_id', userId);
      setFollowerCount(followers || 0);

      const { count: following } = await supabase
        .from('followers').select('*', { count: 'exact', head: true }).eq('follower_id', userId);
      setFollowingCount(following || 0);

      if (currentUserId) {
        const { data: followStatus } = await supabase
          .from('followers').select('*').eq('follower_id', currentUserId).eq('following_id', userId).single();
        setIsFollowing(!!followStatus);
      }
    } catch (error) {
      toast.error('Gagal memuat profil: ' + error.message);
    } finally {
      setLoading(false);
    }
  }, [userId, currentUserId]); 

  useEffect(() => {
    fetchProfileData();
  }, [fetchProfileData]);
  
  // --- FUNGSI DENGAN LOGIKA LENGKAP ---
  const handleFollow = async () => {
    if (!currentUserId) {
      toast.error('Anda harus login untuk mengikuti.');
      return;
    }
    
    setLoadingFollow(true);
    try {
      const { error } = await supabase
        .from('followers')
        .insert({
          follower_id: currentUserId, // Anda
          following_id: userId,       // Dia
        });

      if (error) throw error;

      setIsFollowing(true);
      setFollowerCount((prev) => prev + 1);
    } catch (error) {
      toast.error('Gagal mengikuti: ' + error.message);
    } finally {
      setLoadingFollow(false);
    }
  };

  const handleUnfollow = async () => {
    if (!currentUserId) return;
    
    setLoadingFollow(true);
    try {
      const { error } = await supabase
        .from('followers')
        .delete()
        .eq('follower_id', currentUserId) // Anda
        .eq('following_id', userId);      // Dia

      if (error) throw error;

      setIsFollowing(false);
      setFollowerCount((prev) => prev - 1);
    } catch (error) {
      toast.error('Gagal berhenti mengikuti: ' + error.message);
    } finally {
      setLoadingFollow(false);
    }
  };

  const handlePostDeleted = async (deletedPostId) => {
    // Fungsi ini dipanggil oleh PostCard JIKA user_id-nya cocok
    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', deletedPostId); // Tidak perlu '.eq('user_id', currentUserId)' 
                                 // karena PostCard sudah memvalidasi
      if (error) throw error;
      
      setPosts(prevPosts => prevPosts.filter(post => post.id !== deletedPostId));
      toast.success('Postingan dihapus.');
    } catch (error) {
      toast.error('Gagal menghapus postingan: ' + error.message);
      fetchProfileData();
    }
  };

  // Fungsi untuk membuka modal
  const openFollowModal = (mode) => {
    setModalState({ isOpen: true, mode: mode, modalUserId: userId });
  };
  // --- AKHIR FUNGSI LENGKAP ---


  if (loading) return <div className="container"><p style={{ margin: '15px' }}>Memuat profil...</p></div>;
  if (!profile) return <div className="container"><h2>Profil tidak ditemukan.</h2></div>;

  return (
    <>
      <div className="container" onClick={() => setOpenMenuId(null)}>
        
        <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: '0' }}>
          {/* Header, Banner, Avatar */}
          <div className="profile-header" style={{ position: 'relative' }}>
            <div className="profile-banner-container">
              {profile.banner_url ? (
                <img src={optimizeUrl(profile.banner_url, { width: 600 })} alt="Banner" className="profile-banner-img" />
              ) : (
                <div className="profile-banner-placeholder"></div>
              )}
            </div>
          </div>

          {/* Konten (Info, Tombol, Stats) */}
          <div className="profile-content" style={{ padding: '1.5rem', position: 'relative'}}>
            
            {/* Tombol Aksi (Follow/Edit) */}
            <div className="profile-header-actions">
              {currentUserId && currentUserId === userId && (
                <button 
                  onClick={() => navigate('/settings')} 
                  className="form-button" 
                >
                  Edit Profile
                </button>
              )}
              {currentUserId && currentUserId !== userId && (
                <button 
                  onClick={isFollowing ? handleUnfollow : handleFollow} 
                  disabled={loadingFollow} 
                  className={`form-button ${isFollowing ? 'secondary' : ''}`}
                >
                  {loadingFollow ? 'Loading...' : (isFollowing ? 'Following' : 'Follow')}
                </button>
              )}
              {!currentUserId && (
                <button 
                  onClick={() => toast.error('Anda harus login untuk mengikuti.')}
                  className="form-button"
                >
                  Follow
                </button>
              )}
            </div>

            {/* Wrapper Avatar */}
            <div className="profile-top-content">
              <div className="profile-avatar-container">
                <div onClick={() => setLightboxOpen(true)} style={{ cursor: 'pointer' }}>
                  <LazyLoadImage
                    src={optimizeUrl(profile.avatar_url, { width: 300 })}
                    alt="Avatar"
                    effect="blur"
                    className="profile-avatar-img"
                  />
                </div>
              </div>
            </div>

            {/* Info Profil */}
            <div className="profile-display">
              <h1 className="tebal">@{profile.username || 'Anonymous'}</h1>
              <p className="profile-bio" style={{ marginTop: '0.5rem' }}>
                {profile.bio || "No bio yet"}
              </p>
              
              {profile.created_at && (
                <div className="profile-joined-date">
                  <Calendar size={16} />
                  <span>Bergabung {new Date(profile.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', day: 'numeric' })}</span>
                </div>
              )}
              
              {/* Stats yang Bisa Diklik */}
              <div className="profile-stats-container">
                <span><strong>{posts.length}</strong> postingan</span>
                <button className="profile-stat-link" onClick={() => openFollowModal('followers')}>
                  <strong>{followerCount}</strong> pengikut
                </button>
                <button className="profile-stat-link" onClick={() => openFollowModal('following')}>
                  <strong>{followingCount}</strong> mengikuti
                </button>
              </div>
            </div>
          </div>
        </div>
        
        {/* Tab Bar */}
        <div className="profile-tab-nav">
          <button 
            className={`profile-tab-item ${activeTab === 'posts' ? 'active' : ''}`}
            onClick={() => setActiveTab('posts')}
          >
            Postingan
          </button>
        </div>

        {/* Konten Postingan */}
        {activeTab === 'posts' && (
          <div className="post-feed">
            {posts.length === 0 && (
              <p style={{ margin: '15px' }}>{profile.username || 'Pengguna ini'} belum membuat postingan apapun.</p>
            )}
            {posts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                openMenuId={openMenuId}
                setOpenMenuId={setOpenMenuId}
                onDeleteSuccess={handlePostDeleted} // <-- Sekarang terhubung ke fungsi yang benar
              />
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        slides={lightboxSlides}
        plugins={[Zoom]}
        // --- PERBAIKAN DI SINI ---
        controller={{ 
          closeOnPullDown: true, 
          closeOnBackdropClick: true,
          navigation: lightboxSlides.length > 1 // <-- Ditambahkan di dalam controller
        }}

        render={{ buttonPrev: () => null, buttonNext: () => null }}
        carousel={{ finite: true, swipe: false }}
        keyboard={{ move: false }}
        // --- AKHIR PERBAIKAN ---
        zoom={{ maxZoomPixelRatio: 3, doubleClickDelay: 300 }}
      />
    </>
  );
}