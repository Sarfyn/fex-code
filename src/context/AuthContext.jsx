// src/context/AuthContext.jsx

import React, { createContext, useState, useEffect, useContext, useCallback, useMemo } from 'react'; // <-- TAMBAHKAN useMemo
import { supabase } from '../lib/supabaseClient';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fungsi getProfile sudah dibungkus useCallback, ini bagus.
  const getProfile = useCallback(async () => {
    // Ambil sesi DARI DATABASE, bukan dari state
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setProfile(null);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`username, avatar_url, banner_url, bio`)
        .eq('id', session.user.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.warn('Error fetching profile:', error.message);
      setProfile(null);
    }
  }, []);

  // useEffect listener (Tidak berubah)
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      getProfile().finally(() => setLoading(false));
    });

    // Pasang listener
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // Hanya update saat login/logout (bukan ganti tab)
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
            setSession(session);
            getProfile(); 
        }
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [getProfile]);

  // Fungsi manualLogin (Tidak berubah)
  const manualLogin = async (email, password) => {
    // 1. Coba login
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });
    
    if (error) throw error; // Lemparkan error jika login gagal

    // 2. Jika berhasil, 'data.session' akan ada.
    setSession(data.session);
    
    // 3. Paksa ambil profil SEKARANG JUGA.
    await getProfile(); 
    
    return { data, error };
  };

  
  // --- PERBAIKAN UTAMA DI SINI ---
  // Kita bungkus 'value' dengan useMemo agar object-nya
  // tidak dibuat ulang di setiap render.
  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    profile,
    loading,
    refreshProfile: getProfile,
    manualLogin,
  }), [session, profile, loading, getProfile]); // <-- Tambahkan dependencies
  // --- AKHIR PERBAIKAN ---


  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}