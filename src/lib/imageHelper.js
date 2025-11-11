// src/lib/imageHelper.js

/**
 * Pengecekan sederhana apakah URL adalah video
 * @param {string} url
 * @returns {boolean}
 */
const isVideoUrl = (url) => {
  if (!url) return false;
  return url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogv');
};

/**
 * Menambahkan parameter optimasi ke URL Supabase Storage.
 * @param {string} url - URL media asli.
 * @param {object} options - Opsi transformasi.
 * @param {number} [options.width] - Lebar gambar dalam piksel.
 * @param {number} [options.quality] - Kualitas (0-100), default 75.
 * @returns {string} URL yang sudah dioptimasi (atau URL asli jika video).
 */
export const optimizeUrl = (url, { width, quality = 75 }) => {
  if (!url) {
    return 'https://i.pravatar.cc/150'; 
  }

  // --- PERBAIKAN DI SINI ---
  // Jika ini video, JANGAN optimasi, kembalikan URL asli.
  if (isVideoUrl(url)) {
    return url;
  }
  // --- AKHIR PERBAIKAN ---

  if (!url.includes('supabase.co')) {
    return url;
  }

  const baseUrl = url.split('?')[0];
  const params = new URLSearchParams({
    quality,
    resize: 'cover',
  });

  if (width) {
    params.set('width', width);
  }

  return `${baseUrl}?${params.toString()}`;
};