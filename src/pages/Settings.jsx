// src/pages/Settings.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import ImageCrop from '../components/ImageCrop';
import { FaCamera } from 'react-icons/fa';
import PostCard from '../components/PostCard';
import { optimizeUrl } from '../lib/imageHelper';
import { Calendar } from 'lucide-react';
import FollowListModal from '../components/FollowListModal.jsx';

export default function Settings() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  // State untuk mode UI
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  // State untuk form (data lokal selama edit)
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  
  // State untuk file (data lokal selama edit)
  const [avatarFile, setAvatarFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);

  // State untuk cropper
  const [cropImage, setCropImage] = useState(null);
  const [cropAspect, setCropAspect] = useState(1 / 1);
  const [cropType, setCropType] = useState(null);
  
  // State untuk postingan & tab
  const [myPosts, setMyPosts] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [activeTab, setActiveTab] = useState('posts'); 

  // State baru untuk statistik
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  // State untuk Modal Follow
  const [modalState, setModalState] = useState({ isOpen: false, mode: null, modalUserId: null });

  // (useEffect untuk menutup menu kebab)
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

  // (useEffect untuk mengambil postingan dan statistik)
  useEffect(() => {
    const fetchMyProfileData = async () => {
      if (!user) return;
      try {
        // 1. Ambil postingan
        const { data: postsData, error: postsError } = await supabase
          .from('posts')
          .select(`
            *, user_id, 
            profiles!user_id ( username, avatar_url ),
            post_likes (count),
            comments (count)
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        
        if (postsError) throw postsError;
        setMyPosts(postsData || []);

        // 2. Ambil hitungan Follower (yang mengikuti SAYA)
        const { count: followers } = await supabase
          .from('followers')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', user.id);
        setFollowerCount(followers || 0);

        // 3. Ambil hitungan Following (yang SAYA ikuti)
        const { count: following } = await supabase
          .from('followers')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', user.id);
        setFollowingCount(following || 0);

      } catch (error) {
        toast.error('Gagal mengambil data profil: ' + error.message);
      }
    };
    
    fetchMyProfileData();
    
  }, [user]);

  // --- FUNGSI-FUNGSI HANDLER (LENGKAP) ---
  
  const handleStartEdit = () => {
    // 1. Salin data 'master' dari profile (context) ke state form
    setUsername(profile.username || '');
    setBio(profile.bio || '');
    setAvatarPreview(profile.avatar_url || null);
    setBannerPreview(profile.banner_url || null);
    
    // 2. Reset state file
    setAvatarFile(null);
    setBannerFile(null);
    
    // 3. Masuk mode edit
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    // Reset semua state lokal
    setAvatarFile(null);
    setBannerFile(null);
    setCropImage(null);
  };

  const onFileChange = (e, type) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = () => {
        setCropImage(reader.result);
        setCropType(type);
        setCropAspect(type === 'avatar' ? 1 / 1 : 3 / 1);
      };
      e.target.value = null;
    }
  };

  const onCropComplete = (croppedBlob) => {
    const previewUrl = URL.createObjectURL(croppedBlob);
    if (cropType === 'avatar') {
      setAvatarFile(croppedBlob);
      setAvatarPreview(previewUrl);
    } else if (cropType === 'banner') {
      setBannerFile(croppedBlob);
      setBannerPreview(previewUrl);
    }
    setCropImage(null);
  };

  const uploadFile = async (file, storage, currentUrl) => {
    if (!file) return currentUrl;
    if (currentUrl && currentUrl.includes(user.id)) {
      try {
        const oldFileName = currentUrl.split(`${user.id}/`)[1];
        if (oldFileName) {
          await supabase.storage.from(storage).remove([`${user.id}/${oldFileName}`]);
        }
      } catch (removeError) {
        console.warn("Gagal menghapus file lama:", removeError.message);
      }
    }
    const fileName = `${user.id}/${Date.now()}.jpeg`;
    const { error: uploadError } = await supabase.storage
      .from(storage)
      .upload(fileName, file, { contentType: 'image/jpeg', upsert: true });
    if (uploadError) throw uploadError;
    const { data } = supabase.storage.from(storage).getPublicUrl(fileName);
    return data.publicUrl;
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const newAvatarUrl = await uploadFile(avatarFile, 'avatars', profile.avatar_url);
      const newBannerUrl = await uploadFile(bannerFile, 'banners', profile.banner_url);
      const updates = {
        username: username,
        bio: bio,
        avatar_url: newAvatarUrl,
        banner_url: newBannerUrl,
      };
      const { error: updateError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);
      if (updateError) throw updateError;
      
      await refreshProfile(); // Perbaikan anti-race-condition
      
      toast.success('Profil berhasil diperbarui!');
      setIsEditing(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signOut();
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      navigate('/login'); // Arahkan ke /login (sesuai update baru)
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      const { error } = await supabase.from('posts').delete().eq('id', postId);
      if (error) throw error;
      setMyPosts(myPosts.filter(post => post.id !== postId));
      toast.success('Postingan dihapus.');
    } catch (error) {
      toast.error('Gagal menghapus: ' + error.message);
    }
  };

  const openFollowModal = (mode) => {
    setModalState({ isOpen: true, mode: mode, modalUserId: user.id });
  };
  // --- AKHIR FUNGSI LENGKAP ---


  if (!profile) {
    return <p>Loading...</p>;
  }

  return (
    <>
      <div className="container">
        
        <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: '0' }}>
          
          <div className="profile-header" style={{ position: 'relative' }}>
            
            {/* Bagian Banner (dengan logika edit) */}
            <div className="profile-banner-container">
              {isEditing ? (
                bannerPreview ? (
                  <img src={bannerPreview} alt="Banner" className="profile-banner-img" />
                ) : (
                  <div className="profile-banner-placeholder"></div>
                )
              ) : (
                profile.banner_url ? (
                  <img src={optimizeUrl(profile.banner_url, { width: 600 })} alt="Banner" className="profile-banner-img" />
                ) : (
                  <div className="profile-banner-placeholder"></div>
                )
              )}
              {isEditing && (
                <label htmlFor="banner-upload" className="edit-overlay-button banner-edit-button">
                  <FaCamera /> <span>Edit Banner</span>
                  <input type="file" id="banner-upload" accept="image/*"
                    onChange={(e) => onFileChange(e, 'banner')}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="profile-content" style={{ padding: '1.5rem', position: 'relative' }}>
            
            {/* Tombol Aksi (Absolut di kanan atas) */}
            <div className="profile-header-actions">
              {!isEditing && (
                <button 
                  className="form-button" 
                  onClick={handleStartEdit}
                >
                  Edit Profile
                </button>
              )}
            </div>

            {/* Wrapper untuk Avatar (mengatur margin-top) */}
            <div className="profile-top-content">
              {/* Avatar (dengan logika edit) */}
              <div className="profile-avatar-container">
                {isEditing ? (
                  <LazyLoadImage
                    src={avatarPreview || 'https://i.pravatar.cc/150'}
                    alt="Avatar" effect="blur" className="profile-avatar-img"
                  />
                ) : (
                  <LazyLoadImage
                    src={optimizeUrl(profile.avatar_url, { width: 300 }) || 'https://i.pravatar.cc/150'}
                    alt="Avatar" effect="blur" className="profile-avatar-img"
                  />
                )}
                {isEditing && (
                  <label htmlFor="avatar-upload" className="edit-overlay-button avatar-edit-button">
                    <FaCamera />
                    <input type="file" id="avatar-upload" accept="image/*"
                      onChange={(e) => onFileChange(e, 'avatar')}
                    />
                  </label>
                )}
              </div>
            </div>
            
            {/* Sisa Info Profil */}
            {!isEditing && (
              <div className="profile-display">
                <h1 class="tebal">{profile.username || 'Anonymous'}</h1>
                <p className="profile-email" style={{ color: 'var(--color-text-subtle)', marginTop: '0.25rem' }}>{user.email}</p>
                <p className="profile-bio" style={{ marginTop: '1rem' }}>
                  {profile.bio || "Kamu belum punya bio."}
                </p>
                
                {user.created_at && (
                  <div className="profile-joined-date">
                    <Calendar size={16} />
                    <span>Bergabung {new Date(user.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', day: 'numeric' })}</span>
                  </div>
                )}

                {/* Stats yang Bisa Diklik */}
                <div className="profile-stats-container">
                  <span><strong>{myPosts.length}</strong> postingan</span>
                  <button className="profile-stat-link" onClick={() => openFollowModal('followers')}>
                    <strong>{followerCount}</strong> pengikut
                  </button>
                  <button className="profile-stat-link" onClick={() => openFollowModal('following')}>
                    <strong>{followingCount}</strong> mengikuti
                  </button>
                </div>
              </div>
            )}

            {/* Form Edit */}
            {isEditing && (
              <form onSubmit={handleProfileUpdate} className="profile-edit-form">
                <div className="form-group">
                  <label htmlFor="username">Username</label>
                  <input
                    id="username" className="form-input" type="text"
                    value={username} onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="bio">Bio</label>
                  <textarea
                    id="bio" className="form-input"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tulis sedikit tentang dirimu..."
                    style={{ minHeight: '100px', resize: 'vertical' }}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input id="email" className="form-input" type="email" value={user.email} disabled />
                </div>

                <div className="profile-actions" style={{ marginTop: '1.5rem' }}>
                  <button 
                    type="button"
                    className="form-button secondary" 
                    onClick={handleCancel} disabled={loading}
                  >
                    Batal
                  </button>
                  <button 
                    type="submit"
                    className="form-button" 
                    disabled={loading}
                  >
                    {loading ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </form>
            )}

            {/* Tombol Logout (hanya tampil jika tidak sedang edit) */}
            {!isEditing && (
              <>
                <hr style={{ margin: '2rem 0', borderColor: 'var(--color-border)' }} />
                <button 
                  onClick={handleLogout} 
                  className="form-button secondary" 
                  style={{ width: 'auto' }}
                  disabled={loading}
                >
                  Logout
                </button>
              </>
            )}
          </div>

        </div>

        {/* Tab Bar */}
        <div className="profile-tab-nav">
          <button 
            className={`profile-tab-item ${activeTab === 'posts' ? 'active' : ''}`}
            onClick={() => setActiveTab('posts')}
          >
            Postingan Saya
          </button>
        </div>

        {/* Konten Postingan */}
        {activeTab === 'posts' && (
          <div className="post-feed">
            {myPosts.length === 0 ? (
              <p style={{ margin: '15px' }}>Anda belum membuat postingan apapun.</p>
            ) : (
              myPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  openMenuId={openMenuId}
                  setOpenMenuId={setOpenMenuId}
                  onDeleteSuccess={handleDeletePost}
                />
              ))
            )}
          </div>
        )}
      </div>
      
      {/* Modal Crop */}
      {cropImage && (
        <ImageCrop
          image={cropImage}
          aspect={cropAspect}
          onCropComplete={onCropComplete}
          onClose={() => setCropImage(null)}
        />
      )}

      {/* Modal Follow List */}
      <FollowListModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ isOpen: false, mode: null, modalUserId: null })}
        userId={modalState.modalUserId}
        mode={modalState.mode}
      />
    </>
  );
}