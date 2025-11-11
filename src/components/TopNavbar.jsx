// src/components/TopNavbar.jsx

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { optimizeUrl } from '../lib/imageHelper';
import { Menu, Search, MessageSquare, Bell, Plus, User, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Komponen item notifikasi (Tidak berubah)
function NotificationItem({ notification, onClick }) {
  const { actor, type, comment_content_preview, post_id, actor_id } = notification;
  let message = '';
  
  let actorName = 'Seseorang'; 
  if (actor && actor.username && !actor.username.includes('@')) {
    actorName = actor.username;
  } else if (actor && actor.username && actor.username.includes('@')) {
      actorName = actor.username.split('@')[0];
  }

  switch (type) {
    case 'like_post':
      message = 'menyukai postingan Anda.';
      break;
    case 'like_comment':
      message = 'menyukai komentar Anda.';
      break;
    case 'reply':
      message = `membalas: "${comment_content_preview || '...'}"`;
      break;
    default:
      message = 'memberi Anda notifikasi.';
  }

  const postLink = post_id ? `/post/${post_id}` : '#';
  const actorLink = actor_id ? `/user/${actor_id}` : '#';

  return (
    <div className="notification-item">
      
      <Link to={actorLink} onClick={onClick} className="notification-item-avatar-link">
        <img 
          src={optimizeUrl(actor?.avatar_url, { width: 80 })} 
          alt={actorName}
          className="navbar-avatar"
        />
      </Link>
      
      <p>
        <Link to={actorLink} onClick={onClick} style={{ textDecoration: 'none', color: 'inherit' }}>
          <strong>{actorName}</strong>
        </Link>
        
        {' '} 
        
        <Link to={postLink} onClick={onClick} style={{ textDecoration: 'none', color: 'inherit' }}>
          {message}
        </Link>
      </p>
    </div>
  );
}


export default function TopNavbar({ 
  onToggleSidebar, 
  hasUnread, 
  isNotificationOpen, 
  notifications, 
  onToggleNotification 
}) {
  const { session, profile } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchActive, setIsSearchActive] = useState(false);

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchTerm.trim() !== '') {
      navigate(`/search?q=${searchTerm.trim()}`);
      setIsSearchActive(false);
      setSearchTerm('');
    }
  };

  // --- PERBAIKI LINK AUTH DI SINI ---
  const authLink = session ? "/settings" : "/login"; // Ganti dari /auth ke /login

  return (
    <header className="top-navbar">
      
      {/* --- Tampilan Mobile (md:hidden) --- */}
      <div className="flex md:hidden items-center w-full">
        {!isSearchActive && (
          <>
            <button onClick={onToggleSidebar} className="icon-btn">
              <Menu />
            </button>
            <Link to="/" className="navbar-brand-mobile">
              fex
            </Link>
            <div className="flex-grow" />
            <div className="flex items-center space-x-2">
              <button onClick={() => setIsSearchActive(true)} className="icon-btn">
                <Search size={20} />
              </button>
              <Link to="/chat" className="icon-btn">
                <MessageSquare size={20} />
              </Link>
              
              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <button onClick={onToggleNotification} className="icon-btn" title="Notifikasi">
                  <Bell size={20} />
                  {hasUnread && <div className="notification-badge" />}
                </button>
                
                <AnimatePresence>
                  {isNotificationOpen && (
                    <motion.div
                      className="notification-dropdown"
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95, transition: { duration: 0.1 } }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                    >
                      <div className="notification-header">Notifikasi</div>
                      <div className="notification-list">
                        {notifications.length === 0 ? (
                          <p className="notification-empty">Tidak ada notifikasi baru.</p>
                        ) : (
                          notifications.map((notif) => (
                            <NotificationItem 
                              key={notif.id} 
                              notification={notif} 
                              onClick={() => onToggleNotification(new Event('click'))}
                            />
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link to="/create" className="icon-btn">
                <Plus size={20} />
              </Link>
              <Link to={authLink} className="icon-btn"> {/* <-- GUNAKAN AUTH LINK */}
                {session && profile ? (
                  <img
                    src={optimizeUrl(profile.avatar_url, { width: 60 })}
                    alt="Avatar"
                    className="navbar-avatar"
                  />
                ) : (
                  <User size={20} />
                )}
              </Link>
            </div>
          </>
        )}
        {isSearchActive && (
          <div className="flex items-center w-full space-x-2">
            <button onClick={() => setIsSearchActive(false)} className="icon-btn">
              <ArrowLeft />
            </button>
            <div className="navbar-search-container relative flex-grow">
              <Search size={18} className="navbar-search-icon" />
              <input
                type="text"
                placeholder="Cari Fex..."
                className="navbar-search-input w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearch}
                autoFocus
              />
            </div>
          </div>
        )}
      </div>

      {/* --- Tampilan Desktop (hidden md:flex) --- */}
      <div className="hidden md:flex items-center w-full justify-center">
        <Link to="/" className="navbar-brand-desktop">
          fex
        </Link>

        <div className="navbar-search-container">
          <Search size={18} className="navbar-search-icon" />
          <input
            type="text"
            placeholder="Cari Fex (caption, deskripsi, tag, komentar)"
            className="navbar-search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearch}
          />
        </div>

        <div className="flex items-center space-x-3">
          <Link to="/chat" className="icon-btn" title="Chat">
            <MessageSquare size={22} />
          </Link>
          
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={onToggleNotification} className="icon-btn" title="Notifikasi">
              <Bell size={22} />
              {hasUnread && <div className="notification-badge" />}
            </button>
            
            <AnimatePresence>
              {isNotificationOpen && (
                <motion.div
                  className="notification-dropdown"
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  <div className="notification-header">Notifikasi</div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <p className="notification-empty">Tidak ada notifikasi baru.</p>
                    ) : (
                      notifications.map((notif) => (
                        <NotificationItem 
                          key={notif.id} 
                          notification={notif} 
                          onClick={() => onToggleNotification(new Event('click'))}
                        />
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <Link to="/create" className="navbar-create-btn">
            <Plus size={18} />
            <span>Post</span>
          </Link>
          <Link to={authLink} className="icon-btn" title="Profile"> {/* <-- GUNAKAN AUTH LINK */}
            {session && profile ? (
              <img
                src={optimizeUrl(profile.avatar_url, { width: 80 })}
                alt="Avatar"
                className="navbar-avatar-desktop"
              />
            ) : (
              <User size={22} />
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}