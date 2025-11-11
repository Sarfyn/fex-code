// src/pages/VerifyOtp.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function VerifyOtp() {
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  useEffect(() => {
    if (!email) {
      toast.error("Sesi tidak valid. Silakan kembali ke halaman login.");
      navigate('/auth');
    }
  }, [email, navigate]);

  useEffect(() => {
    if (timer <= 0) {
      setCanResend(true);
      return;
    }
    const interval = setInterval(() => {
      setTimer((prevTimer) => prevTimer - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleVerify = async (e) => {
    e.preventDefault();
    // Hapus validasi timer dari sini agar tidak bentrok
    // dengan pesan error asli dari Supabase
    
    setError(null);
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email,
        token: token.trim(), // Pastikan tidak ada spasi
        type: 'signup',
      });

      if (error) throw error;
      
      if (data.session) {
        toast.success('Verifikasi berhasil! Selamat datang.');
        navigate('/');
      } else {
        throw new Error('Gagal memverifikasi. Sesi tidak ditemukan.');
      }
      
    } catch (error) {
      // Tampilkan error "Token has expired" jika memang itu masalahnya
      setError(error.message); 
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!canResend || loading) return;
    setLoading(true);
    setError(null);
    try {
      await supabase.auth.resend({ type: 'signup', email: email });
      toast.success('Kode verifikasi baru telah dikirim.');
      setTimer(60);
      setCanResend(false);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <h1>Verifikasi Email</h1>
      <p style={{ textAlign: 'center', color: 'var(--color-text-subtle)', marginTop: '-1.5rem', marginBottom: '2rem' }}>
        Kami telah mengirim kode verifikasi ke **{email || 'email Anda'}**.
      </p>

      <form onSubmit={handleVerify}>
        <div className="form-group">
          <label htmlFor="token">Kode Verifikasi</label>
          <input
            id="token"
            className="form-input"
            type="text"
            placeholder="Salin kode dari email..."
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
            // --- PERBAIKAN: HAPUS 'maxLength={6}' DARI SINI ---
          />
        </div>

        {error && <p className="error-message">{error}</p>}

        <button className="form-button" type="submit" disabled={loading}>
          {loading ? 'Memverifikasi...' : 'Verifikasi'}
        </button>

        <div className="form-group" style={{ textAlign: 'center', marginTop: '1.5rem', marginBottom: 0 }}>
          {canResend ? (
            <p>
              Tidak menerima kode?{' '}
              <button
                type="button"
                onClick={handleResend}
                disabled={loading}
                className="resend-button"
              >
                Kirim ulang
              </button>
            </p>
          ) : (
            <p style={{ color: 'var(--color-text-subtle)' }}>
              Kirim ulang kode dalam {timer} detik
            </p>
          )}
        </div>
      </form>
    </div>
  );
}