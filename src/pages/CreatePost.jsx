// src/pages/CreatePost.jsx

import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FaImage, FaVideo, FaTimes } from 'react-icons/fa';

const bytesToMB = (bytes) => (bytes / (1024 * 1024)).toFixed(2);

export default function CreatePost() {
  const [loading, setLoading] = useState(false);
  const [caption, setCaption] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState([]);
  const [currentTag, setCurrentTag] = useState('');
  const [files, setFiles] = useState([]);
  
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  // (Fungsi sanitizeImageFile, addTag, handleTagChange, handleTagKeyDown, removeTag, removeFile tidak berubah)
  async function sanitizeImageFile(file, maxW = 1600, quality = 0.82) {
    if (!file.type.startsWith('image/')) return file;
    const dataUrl = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = dataUrl;
    });
    const ratio = img.width / img.height;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(maxW, img.width);
    canvas.height = Math.round(canvas.width / ratio);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
    return new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' });
  }

  const handleFileChange = async (e) => {
    if (!e.target.files) return;

    const MAX_IMAGE_SIZE_MB = 5;
    const MAX_VIDEO_SIZE_MB = 10;
    const MAX_FILES = 5;
    
    const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;
    const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

    const selected = Array.from(e.target.files);
    
    const processed = await Promise.all(selected.map(async (file) => {
      
      if (file.type.startsWith('video/')) {
        if (file.size > MAX_VIDEO_SIZE_BYTES) {
          toast.error(`Video terlalu besar (Max ${MAX_VIDEO_SIZE_MB}MB): ${file.name}`, { duration: 5000 });
          return null;
        }
        return file;
      }

      if (file.type.startsWith('image/')) {
        if (file.size > MAX_IMAGE_SIZE_BYTES) {
          toast.error(`Foto terlalu besar (Max ${MAX_IMAGE_SIZE_MB}MB): ${file.name}`, { duration: 5000 });
          return null;
        }
        return await sanitizeImageFile(file);
      }

      // Jika file bukan gambar atau video (misal .HEIC yang tidak dikenali)
      // Coba paksa proses sebagai gambar JIKA ukurannya lolos
      if (file.size <= MAX_IMAGE_SIZE_BYTES) {
        toast.success('Memproses file (mungkin butuh waktu)...');
        try {
          return await sanitizeImageFile(file);
        } catch (imgError) {
          toast.error(`Format file tidak didukung: ${file.name}`);
          return null;
        }
      } else {
         toast.error(`File terlalu besar (Max ${MAX_IMAGE_SIZE_MB}MB): ${file.name}`, { duration: 5000 });
         return null;
      }
    }));

    const valid = processed.filter(Boolean);
    const combined = [...files, ...valid].slice(0, MAX_FILES);
    
    if (files.length + valid.length > MAX_FILES) {
      toast.error('Maksimal 5 file.');
    }

    setFiles(combined);
    e.target.value = null;
  };

  const addTag = (tagToAdd) => {
    const newTag = tagToAdd.trim().replace(/,/g, '');
    if (newTag && !tags.includes(newTag)) {
      if (tags.length < 10) {
        setTags([...tags, newTag]);
      } else {
        toast.error('Maksimal 10 tagar.');
      }
    }
  };
  const handleTagChange = (e) => {
    const value = e.target.value;
    if (value.endsWith(',') || value.endsWith(' ')) {
      const newTag = value.slice(0, -1); 
      addTag(newTag);
      setCurrentTag('');
    } else {
      if (value.includes(' ')) {
        toast.error('Tagar tidak boleh mengandung spasi.', { id: 'tag-space-error' });
        return;
      }
      setCurrentTag(value);
    }
  };
  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(currentTag);
      setCurrentTag('');
    }
    else if (e.key === 'Backspace' && !currentTag) {
      removeTag(tags.length - 1);
    }
  };
  const removeTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };
  const removeFile = (indexToRemove) => {
    setFiles(files.filter((_, index) => index !== indexToRemove));
  };

  // --- PERBAIKAN DI DALAM FUNGSI INI ---
  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Anda harus login untuk memposting");
      return;
    }

    if (!caption.trim() || !content.trim()) {
      return toast.error('Caption dan Deskripsi wajib diisi.');
    }
    if (tags.length === 0 && !currentTag.trim()) {
        return toast.error('Harap masukkan minimal satu tagar.');
    }

    setLoading(true);

    try {
      const uploadPromises = files.map(async (file) => {
        
        // --- PERBAIKAN DIMULAI DI SINI ---
        // 1. Bersihkan nama file dari spasi dan karakter aneh
        const cleanName = file.name
          .replace(/\s+/g, '_')               // Ganti spasi dengan _
          .replace(/[^a-zA-Z0-9_.-]/g, ''); // Hapus semua selain huruf, angka, _, -, .
        
        // 2. Gunakan nama file yang sudah bersih
        const fileName = `${user.id}/${Date.now()}-${cleanName}`;
        // --- AKHIR PERBAIKAN ---

        const { data, error } = await supabase.storage.from('media').upload(fileName, file);
        if (error) throw new Error(`Gagal meng-upload ${file.name}: ${error.message}`);
        const { data: { publicUrl } } = supabase.storage.from('media').getPublicUrl(fileName);
        return publicUrl;
      });
      const uploadedMediaUrls = await Promise.all(uploadPromises);

      const finalTags = [...tags];
      if (currentTag.trim() && !tags.includes(currentTag.trim())) {
        finalTags.push(currentTag.trim());
      }
      
      const newPostData = {
        caption: caption,
        content: content,
        user_id: user.id,
        media_urls: uploadedMediaUrls,
        tags: finalTags, 
      };

      const { data: insertedPost, error } = await supabase
        .from('posts')
        .insert(newPostData)
        .select()
        .single();

      if (error) throw error;

      const tempPostForFeed = {
        ...insertedPost,
        profiles: {
          username: profile.username,
          avatar_url: profile.avatar_url
        },
        post_likes: [{ count: 0 }],
        comments: [{ count: 0 }]
      };

      sessionStorage.setItem('tempNewPost', JSON.stringify(tempPostForFeed));

      toast.success('Postingan berhasil dibuat!');
      navigate('/');

    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  // --- JSX (Tidak berubah) ---
  return (
    <div className="container">
      <div className="card">
        <h1 class="bold">Buat Postingan Baru</h1><br></br>
        <form onSubmit={handlePostSubmit}>
          {/* ... (semua form group Anda) ... */}
          <div className="form-group">
            <label htmlFor="caption">Caption*</label>
            <input id="caption" className="form-input" type="text" placeholder="Judul postingan Anda..." value={caption} onChange={(e) => setCaption(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="content">Deskripsi*</label>
            <textarea id="content" className="form-input" placeholder="Tulis deskripsi Anda..." value={content} onChange={(e) => setContent(e.target.value)} style={{ minHeight: '150px', width: '100%', resize: 'vertical' }} />
          </div>
          <div className="form-group">
            <label htmlFor="tags">Tagar*</label>
            <div className="tag-input-container">
              {tags.map((tag, index) => (
                <div key={index} className="tag-pill">
                  {tag}
                  <button type="button" className="tag-remove-btn" onClick={() => removeTag(index)}><FaTimes size={10} /></button>
                </div>
              ))}
              <input id="tags" type="text" className="tag-input-field" placeholder={tags.length === 0 ? "abandoned, rooftoping..." : ""} value={currentTag} onChange={handleTagChange} onKeyDown={handleTagKeyDown} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="media" className="form-button secondary" style={{ width: 'auto', textAlign: 'center' }}>
              Upload Gambar (Max 5MB) / Video (Max 10MB)
            </label>
            <input id="media" type="file" multiple accept="image/*,video/*" onChange={handleFileChange} style={{ display: 'none' }} disabled={files.length >= 5} />
            {files.length >= 5 && <small style={{display: 'block', marginTop: '10px', color: 'var(--color-text-subtle)'}}>Batas 5 file tercapai.</small>}
          </div>
          {files.length > 0 && (
            <div className="file-preview-container">
              {files.map((file, index) => (
                <div key={index} className="file-preview-item">
                  <div className="file-preview-icon">
                    {file.type.startsWith('image/') ? <FaImage size={20} /> : <FaVideo size={20} />}
                  </div>
                  <div className="file-preview-details">
                    <span className="file-preview-name">{file.name}</span>
                    <span className="file-preview-size">{bytesToMB(file.size)} MB</span>
                  </div>
                  <button type="button" className="file-remove-btn" onClick={() => removeFile(index)}><FaTimes /></button>
                </div>
              ))}
            </div>
          )}
          <button className="form-button" type="submit" disabled={loading} style={{ marginTop: '1.5rem' }}>
            {loading ? 'Memposting...' : 'Post'}
          </button>
        </form>
      </div>
    </div>
  );
}