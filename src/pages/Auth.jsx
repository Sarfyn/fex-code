// src/pages/Auth.jsx

import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext'; // <-- 1. IMPOR useAuth

export default function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  
  const { manualLogin } = useAuth(); // <-- 2. AMBIL FUNGSI BARU

  // --- 3. PERBARUI FUNGSI LOGIN ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Panggil fungsi dari context, BUKAN supabase.auth
      const { data, error } = await manualLogin(email, password);

      if (error) throw error;
      
      // Karena kita 'await manualLogin', kita tahu
      // context SUDAH ter-update SEBELUM kita navigasi.
      navigate('/'); 

    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fungsi Register (tidak berubah)
  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: email,
        password: password,
      });
      
      if (signUpError) throw signUpError;
      
      toast.success('Registrasi berhasil! Cek email Anda untuk kode verifikasi.');
      navigate('/verify-otp', { state: { email: email } }); 
      
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // --- JSX (Tidak berubah) ---
  return (
    <div className="auth-container">
      <h1>fex</h1>
      <p style={{ textAlign: 'center', color: 'var(--color-text-subtle)', marginTop: '-1.5rem', marginBottom: '2rem' }}>
        Your minimal urbex social media.
      </p>

      <form onSubmit={handleLogin}>
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            className="form-input"
            type="email"
            placeholder="email@anda.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            className="form-input"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <p className="error-message">{error}</p>}

        <button className="form-button" type="submit" disabled={loading}>
          {loading ? 'Loading...' : 'Login'}
        </button>

        <button 
          className="form-button secondary" 
          type="button" 
          onClick={handleRegister} 
          disabled={loading}
        >
          {loading ? '...' : 'Register'}
        </button>
      </form>
    </div>
  );
}