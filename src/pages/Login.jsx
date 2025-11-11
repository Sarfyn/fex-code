// src/pages/Login.jsx

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false); // State untuk checkbox
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { manualLogin } = useAuth(); // Ambil fungsi login dari context

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);

    // 1. Ceklis Syarat & Ketentuan
    if (!agreed) {
      setError("Anda harus menyetujui Syarat & Ketentuan untuk login.");
      return;
    }
    
    setLoading(true);

    try {
      const { data, error } = await manualLogin(email, password);

      if (error) throw error;
      
      // Navigasi ke Halaman Utama setelah context di-update
      navigate('/'); 

    } catch (error) {
      // --- PERUBAHAN DI SINI SESUAI PERMINTAAN ANDA ---
      
      // 1. Cek jika email tidak terdaftar
      // (Supabase terkadang mengirim 'Invalid login' untuk ini juga demi keamanan)
      if (error.message.includes('Email not found') || error.message.includes('User not found')) {
        setError('email ini belom terdaftar silahkan sign up');
      
      // 2. Cek jika email benar tapi password salah
      } else if (error.message.includes('Invalid login credentials')) {
        setError('email atau password salah');
      
      // 3. Tampilkan error lain jika ada (misal: "Email not confirmed")
      } else {
        setError(error.message);
      }
      // --- AKHIR PERUBAHAN ---

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <h1>Login</h1>
      <p style={{ textAlign: 'center', color: 'var(--color-text-subtle)', marginTop: '-1.5rem', marginBottom: '2rem' }}>
        Selamat datang kembali.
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

        {/* 3. Checkbox Syarat & Ketentuan */}
        <div className="form-group-checkbox">
          <input
            type="checkbox"
            id="terms-login"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <label htmlFor="terms-login">
            Saya telah membaca dan setuju dengan 
            <Link to="/terms" target="_blank"> Syarat & Ketentuan</Link>.
          </label>
        </div>

        {error && <p className="error-message">{error}</p>}

        {/* 4. Tombol dinonaktifkan jika belum setuju */}
        <button className="form-button" type="submit" disabled={loading || !agreed}>
          {loading ? 'Loading...' : 'Login'}
        </button>

        {/* 5. Link ke Halaman Signup */}
        <p className="auth-switch-link">
          Belum punya akun? <Link to="/signup">Daftar di sini</Link>
        </p>
      </form>
    </div>
  );
}