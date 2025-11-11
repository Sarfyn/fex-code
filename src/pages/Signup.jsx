// src/pages/Signup.jsx

import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);

    if (!agreed) {
      setError("Anda harus menyetujui Syarat & Ketentuan untuk mendaftar.");
      return;
    }

    setLoading(true);

    try {
      
      const username = email.split('@')[0];

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            username: username,
            avatar_url: null 
          }
        }
      });
      
      // --- PERBAIKAN LOGIKA DIMULAI DI SINI ---

      // 1. Cek dulu apakah ada error teknis (misal: password kependekan)
      if (signUpError) {
        throw signUpError;
      }

      // 2. INI KUNCINYA: Cek apakah pengguna sudah ada.
      //    Jika sudah ada, 'identities' akan jadi array kosong.
      if (signUpData.user && signUpData.user.identities && signUpData.user.identities.length === 0) {
        // Jika user ada, set error dan HENTIKAN eksekusi
        setError('Email ini telah terdaftar. Silakan login.');
        setLoading(false); // Pastikan loading berhenti
        return; // <-- Menghentikan fungsi agar tidak navigasi
      }

      // 3. Jika lolos = pengguna baru, lanjutkan ke verifikasi OTP
      toast.success('Registrasi berhasil! Cek email Anda untuk kode verifikasi.');
      navigate('/verify-otp', { state: { email: email } }); 
      
      // --- AKHIR PERBAIKAN LOGIKA ---
      
    } catch (error) {
      // Blok catch ini sekarang untuk error lain (spt di 'throw signUpError')
      setError(error.message);
    } finally {
      // 'finally' akan tetap berjalan, tapi jika 'return' dipanggil,
      // kita pastikan 'setLoading(false)' sudah diatur
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <h1>Daftar Akun Baru</h1>
      <p style={{ textAlign: 'center', color: 'var(--color-text-subtle)', marginTop: '-1.5rem', marginBottom: '2rem' }}>
        Bergabunglah dengan komunitas fex.
      </p>

      <form onSubmit={handleRegister}>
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
            placeholder="Minimal 6 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="form-group-checkbox">
          <input
            type="checkbox"
            id="terms-signup"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <label htmlFor="terms-signup">
            Saya telah membaca dan setuju dengan 
            <Link to="/terms" target="_blank"> Syarat & Ketentuan</Link>.
          </label>
        </div>

        {error && <p className="error-message">{error}</p>}

        <button className="form-button" type="submit" disabled={loading || !agreed}>
          {loading ? 'Mendaftar...' : 'Daftar'}
        </button>

        <p className="auth-switch-link">
          Sudah punya akun? <Link to="/login">Login di sini</Link>
        </p>
      </form>
    </div>
  );
}