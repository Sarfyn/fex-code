// src/components/Layout.jsx

import React, { useState, useEffect, useCallback } from 'react'; // Impor useCallback
import { Outlet } from 'react-router-dom';
import TopNavbar from './TopNavbar';
import LeftSidebar from './LeftSidebar';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { motion, AnimatePresence } from 'framer-motion';

export default function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user } = useAuth(); // Ambil seluruh object user
  const userId = user?.id; // <-- PERUBAHAN 1: Simpan ID stabil di variabel

  // --- State Notifikasi ---
  const [notifications, setNotifications] = useState([]);
  const [hasUnread, setHasUnread] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  
  // --- BLOK LOGIKA NOTIFIKASI BARU ---

  // 1. Fungsi fetchNotifications
  const fetchNotifications = useCallback(async () => {
    // Gunakan 'userId' dari atas, bukan 'user.id' langsung di sini
    if (!userId) return; 
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select(`*, actor:profiles!actor_id (username, avatar_url)`)
        .eq('user_id', userId) // <-- Gunakan ID stabil
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setNotifications(data);
    } catch (error) {
      console.error('Error fetching notifications:', error.message);
    }
  }, [userId]); // <-- PERUBAHAN 2: Buat fungsi ini bergantung HANYA pada 'userId'


  // 2. useEffect untuk mengambil data dan mendengarkan realtime
  useEffect(() => {
    if (!userId) {
        setNotifications([]);
        setHasUnread(false);
        return;
    }

    // Ambil data notifikasi awal
    fetchNotifications();

    // Siapkan channel realtime
    const channel = supabase.channel(`notifications:${userId}`) // <-- Gunakan ID stabil
      .on(
        'postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'notifications',
          filter: `user_id=eq.${userId}` // <-- Gunakan ID stabil
        }, 
        async (payload) => {
          const { data: newNotification, error } = await supabase
            .from('notifications')
            .select('*, actor:profiles!actor_id (username, avatar_url)')
            .eq('id', payload.new.id)
            .single();
          
          if (!error) {
            setNotifications(currentNotifications => [newNotification, ...currentNotifications]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchNotifications]); // <-- PERUBAHAN 3: Efek ini HANYA bergantung pada 'userId' dan 'fetchNotifications'


  // 3. useEffect untuk mengurus titik oranye (hasUnread)
  // (Kode ini sudah benar dari sebelumnya, biarkan saja)
  useEffect(() => {
    if (isNotificationOpen) {
      setHasUnread(false);
      return;
    }
    const hasNew = notifications.some(n => !n.is_read);
    setHasUnread(hasNew);
  }, [notifications, isNotificationOpen]);

  
  // 4. Fungsi toggle (sudah benar dari sebelumnya)
  const toggleNotificationDropdown = (e) => {
    e.stopPropagation();
    const becomingOpen = !isNotificationOpen;
    setIsNotificationOpen(becomingOpen);
    
    if (becomingOpen && hasUnread) {
      // Optimistic update
      setNotifications(currentNotifications => 
        currentNotifications.map(n => 
          n.is_read ? n : { ...n, is_read: true }
        )
      );

      // Kirim update ke DB (di background)
      supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId) // <-- Gunakan ID stabil
        .eq('is_read', false)
        .then();
    }
  };

  // --- AKHIR BLOK LOGIKA NOTIFIKASI BARU ---


  const closeAllPopups = () => {
    setIsSidebarOpen(false);
    setIsNotificationOpen(false);
  }
  
  return (
    <div className="app-layout">
      
      {/* Navbar Atas */}
      <TopNavbar 
        onToggleSidebar={() => {
          setIsSidebarOpen(prev => !prev);
          setIsNotificationOpen(false);
        }} 
        hasUnread={hasUnread}
        isNotificationOpen={isNotificationOpen}
        notifications={notifications}
        onToggleNotification={toggleNotificationDropdown}
      />
      
      {/* Sidebar Kiri (Desktop) */}
      <nav className="left-sidebar-desktop">
        <LeftSidebar onClose={() => {}} /> 
      </nav>
      
      {/* Konten Utama */}
      <main className="main-content" onClick={closeAllPopups}>
        <Outlet />
      </main>

      {/* --- SIDEBAR MOBILE --- */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            className="mobile-sidebar-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAllPopups}
          />
        )}
      </AnimatePresence>
      
      <motion.nav
        className="mobile-sidebar"
        initial={{ x: '-100%' }}
        animate={{ x: isSidebarOpen ? '0%' : '-100%' }}
        transition={{ type: 'tween', ease: 'easeOut', duration: 0.3 }}
      >
        <LeftSidebar onClose={closeAllPopups} />
      </motion.nav>
    </div>
  );
}