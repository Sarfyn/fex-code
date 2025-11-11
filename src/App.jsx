// src/App.jsx

// Impor 'lazy' dan 'Suspense' untuk code-splitting (performa)
import React, { lazy, Suspense } from 'react'; 
// --- PERBAIKAN DI BARIS INI ---
import { Routes, Route, Link } from 'react-router-dom'; // <-- TAMBAHKAN 'Link' DI SINI
// --- AKHIR PERBAIKAN ---
import { useAuth } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';

// --- Impor Halaman Secara Dinamis (Lazy Loading) ---
// HAPUS: const Auth = lazy(() => import('./pages/Auth'));
const Login = lazy(() => import('./pages/Login.jsx')); // <-- BARU
const Signup = lazy(() => import('./pages/Signup.jsx')); // <-- BARU
const Home = lazy(() => import('./pages/Home'));
const CreatePost = lazy(() => import('./pages/CreatePost'));
const Settings = lazy(() => import('./pages/Settings'));
const PostDetail = lazy(() => import('./pages/PostDetail'));
const UserProfile = lazy(() => import('./pages/UserProfile'));
const VerifyOtp = lazy(() => import('./pages/VerifyOtp'));
const Search = lazy(() => import('./pages/Search'));
const ExploreUsers = lazy(() => import('./pages/ExploreUsers'));
const FollowingFeed = lazy(() => import('./pages/FollowingFeed.jsx'));

// --- Impor Komponen Statis (Layout) ---
import Layout from './components/Layout';

// Komponen placeholder sederhana saat halaman dimuat
function PageLoading() {
  return (
    <div className="container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
      <p>Memuat halaman...</p>
    </div>
  );
}

// Komponen untuk melindungi rute
function ProtectedRoute({ children }) {
  const { session, loading } = useAuth();
  if (loading) return <PageLoading />; // Tampilkan loading jika status auth belum siap
  // --- PERBAIKAN: Arahkan ke /login jika tidak ada sesi ---
  if (!session) {
    return (
      <div className="container" style={{ padding: '2rem' }}>
        {/* Sekarang <Link> ini akan berfungsi karena sudah diimpor */}
        <p>Anda harus login untuk mengakses halaman ini. <Link to="/login">Login di sini</Link>.</p>
      </div>
    );
  }
  return children;
}

// Komponen Aplikasi Utama
export default function App() {
  return (
    <>
      {/* Container untuk notifikasi pop-up (react-hot-toast) */}
      <Toaster 
        position="top-center" 
        reverseOrder={false}
        toastOptions={{
          duration: 3000,
          style: {
            background: 'var(--color-text-main)',
            color: 'var(--color-bg-card)',
          },
        }}
      />

      {/* Suspense membungkus Routes untuk menangani lazy loading */}
      <Suspense fallback={<PageLoading />}>
        <Routes>
          {/* Rute yang menggunakan Layout (Navbar Atas & Sidebar Kiri) */}
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/explore" element={<ExploreUsers />} /> 
            <Route path="/search" element={<Search />} />
            <Route path="/user/:id" element={<UserProfile />} />
            <Route path="/post/:id" element={<PostDetail />} />
            
            <Route 
              path="/following"
              element={<ProtectedRoute><FollowingFeed /></ProtectedRoute>}
            />
            <Route 
              path="/create" 
              element={<ProtectedRoute><CreatePost /></ProtectedRoute>} 
            />
            <Route 
              path="/settings"
              element={<ProtectedRoute><Settings /></ProtectedRoute>}
            />

            <Route path="/rooftoping" element={<PageLoading />} />
            <Route path="/climbing" element={<PageLoading />} />
            <Route path="/terms" element={<PageLoading />} />
          </Route>

          {/* Rute yang TIDAK menggunakan Layout (Full-screen) */}
          {/* --- PERBARUI RUTE AUTH --- */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/verify-otp" element={<VerifyOtp />} />
          {/* HAPUS: <Route path="/auth" element={<Auth />} /> */}
        </Routes>
      </Suspense>
    </>
  );
}