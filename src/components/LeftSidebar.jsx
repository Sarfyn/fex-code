// src/components/LeftSidebar.jsx

import React from 'react';
import { Link } from 'react-router-dom';
// --- 1. IMPOR IKON BARU ---
import { Compass, Mountain, TrendingUp, ShieldCheck, Home, Users } from 'lucide-react'; 

// Komponen link helper
function SidebarLink({ to, icon: Icon, text, onClick }) {
  return (
    <Link to={to} className="sidebar-link" onClick={onClick}>
      <Icon size={20} />
      <span>{text}</span>
    </Link>
  );
}

export default function LeftSidebar({ onClose }) { 
  // Daftar link utama
  const navLinks = [
    { to: "/", icon: Home, text: "Home" },
    { to: "/following", icon: Users, text: "Mengikuti" }, // <-- 2. TAMBAHKAN LINK BARU
    { to: "/explore", icon: Compass, text: "Explore" },
    { to: "/rooftoping", icon: Mountain, text: "Rooftoping" },
    { to: "/climbing", icon: TrendingUp, text: "Climbing" },
  ];

  return (
    <>
      {/* --- KONTEN SIDEBAR (UNIFIED) --- */}
      <div className="p-4">
        {/* Link Utama */}
        {navLinks.map((link) => (
          <SidebarLink
            key={link.text}
            to={link.to}
            icon={link.icon}
            text={link.text}
            onClick={onClose} // Tutup menu saat link diklik (di mobile)
          />
        ))}

        {/* --- SECTION LAINNYA --- */}
        <div className="mt-4 pt-4 border-t border-gray-200">
            <h3 className="text-sm font-semibold mb-2 uppercase text-gray-500">Legal</h3>
            <SidebarLink
              to="/terms"
              icon={ShieldCheck}
              text="Terms"
              onClick={onClose}
            />
        </div>
      </div>
    </>
  );
}