// src/components/CustomVideoPlayer.jsx

import React, { useRef, useState, useEffect } from 'react';
import { FaPlay, FaPause, FaVolumeUp, FaVolumeMute, FaDownload, FaExpand, FaCompress } from 'react-icons/fa';
import { AiOutlineFullscreenExit } from 'react-icons/ai'; 
import toast from 'react-hot-toast'; // <-- TAMBAHKAN BARIS INI

const CustomVideoPlayer = ({ slide, downloadUrl, isLightbox }) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  
  // --- PERBAIKAN 1 ---
  // Mulai dengan autoPlay (isPlaying=true) dan Muted (isMuted=true)
  const [isPlaying, setIsPlaying] = useState(true); 
  const [isMuted, setIsMuted] = useState(true);
  // --- AKHIR PERBAIKAN 1 ---
  
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isHovering, setIsHovering] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Ref untuk menyimpan volume sebelum di-mute
  const volumeBeforeMute = useRef(1);

  // --- PERBAIKAN 2: Memperbaiki Crash ---
  useEffect(() => {
    const timer = setTimeout(() => {
      // TAMBAHKAN PENGECEKAN INI
      if (containerRef.current) { 
        if (isPlaying && !isHovering && !isFullscreen) {
          containerRef.current.style.cursor = 'none';
        } else {
          containerRef.current.style.cursor = 'default';
        }
      }
    }, 1500); 

    return () => {
      clearTimeout(timer);
      if (containerRef.current) {
        containerRef.current.style.cursor = 'default';
      }
    };
  }, [isPlaying, isHovering, isFullscreen]);
  // --- AKHIR PERBAIKAN 2 ---

  // Update state waktu video
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  // Set durasi video
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      // Atur volume dan mute awal
      videoRef.current.volume = isMuted ? 0 : volume;
      videoRef.current.muted = isMuted;
    }
  };

  // Toggle Play/Pause
  const togglePlay = (e) => {
    // Hentikan propagasi agar tidak menutup lightbox
    e?.stopPropagation(); 
    
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  // Seek video
  const handleSeek = (e) => {
    e.stopPropagation();
    if (videoRef.current) {
      const seekTime = (e.nativeEvent.offsetX / e.currentTarget.offsetWidth) * duration;
      videoRef.current.currentTime = seekTime;
      setCurrentTime(seekTime);
    }
  };

  // Atur volume
  const handleVolumeChange = (e) => {
    e.stopPropagation();
    const newVolume = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
      if (newVolume > 0) {
        volumeBeforeMute.current = newVolume;
      }
    }
  };

  // --- PERBAIKAN 3: Logika Mute ---
  const toggleMute = (e) => {
    e.stopPropagation();
    if (videoRef.current) {
      const currentlyMuted = videoRef.current.muted;
      if (currentlyMuted) {
        // Jika sedang di-mute, kembalikan volume
        const newVolume = volumeBeforeMute.current > 0 ? volumeBeforeMute.current : 1;
        videoRef.current.muted = false;
        videoRef.current.volume = newVolume;
        setVolume(newVolume);
        setIsMuted(false);
      } else {
        // Jika tidak di-mute, simpan volume saat ini lalu mute
        volumeBeforeMute.current = videoRef.current.volume;
        videoRef.current.muted = true;
        videoRef.current.volume = 0; // (banyak browser butuh ini)
        setVolume(0); // Set slider ke 0
        setIsMuted(true);
      }
    }
  };
  // --- AKHIR PERBAIKAN 3 ---

  // Format waktu
  const formatTime = (time) => {
    if (isNaN(time) || time === Infinity) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

// Download media (VERSI PERBAIKAN)
  const handleDownload = async (e) => {
    e.stopPropagation();
    if (!downloadUrl) return;

    // Beri tahu user proses dimulai
    toast.success('Memulai unduhan, mohon tunggu...', { id: 'download-toast' });

    try {
      // 1. Fetch video data dari URL Supabase
      const response = await fetch(downloadUrl);
      
      // 2. Dapatkan data sebagai Blob (binary large object)
      const blob = await response.blob();
      
      // 3. Buat URL lokal di browser untuk blob ini
      const localUrl = window.URL.createObjectURL(blob);
      
      // 4. Buat link
      const link = document.createElement('a');
      link.href = localUrl;
      
      // 5. Ekstrak nama file asli dari URL (abaikan parameter query)
      const filename = downloadUrl.substring(downloadUrl.lastIndexOf('/') + 1).split('?')[0];
      link.download = filename || 'video.mp4'; // Beri nama file
      
      // 6. Klik link secara virtual
      document.body.appendChild(link);
      link.click();
      
      // 7. Hapus link dan URL lokal setelah selesai
      document.body.removeChild(link);
      window.URL.revokeObjectURL(localUrl);
      
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Gagal mengunduh file.');
    }
  };
  // Fullscreen logic
  const toggleFullscreen = (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      } else if (containerRef.current.webkitRequestFullscreen) { /* Safari */
        containerRef.current.webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) { /* Safari */
        document.webkitExitFullscreen();
      }
    }
  };
  
  // Listener untuk state fullscreen
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Klik di kontainer (di luar kontrol) akan play/pause
  const handleContainerClick = () => {
    if (isLightbox) {
      togglePlay();
    }
  };

  return (
    <div
      ref={containerRef}
      className="custom-video-player-container"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onClick={handleContainerClick} // Klik di area video
    >
      <video
        ref={videoRef}
        src={slide.sources[0].src}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
        className="custom-video-player-video"
        playsInline // Penting untuk iOS
        autoPlay    // --- PERBAIKAN 4 ---
        muted       // --- PERBAIKAN 4 ---
        loop
      />

      <div 
        className={`video-controls ${(!isPlaying || isHovering || isFullscreen) ? 'visible' : ''}`}
        onClick={(e) => e.stopPropagation()} // Cegah klik di kontrol
      >
        <div className="progress-bar-container" onClick={handleSeek}>
          <div className="progress-bar" style={{ width: `${(currentTime / duration) * 100}%` }}></div>
        </div>

        <div className="control-buttons">
          <button onClick={togglePlay} className="control-btn" title={isPlaying ? "Pause" : "Play"}>
            {isPlaying ? <FaPause /> : <FaPlay />}
          </button>
          <span className="time-display">{formatTime(currentTime)} / {formatTime(duration)}</span>

          <div className="volume-control">
            <button onClick={toggleMute} className="control-btn" title={isMuted ? "Unmute" : "Mute"}>
              {isMuted || volume === 0 ? <FaVolumeMute /> : <FaVolumeUp />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={handleVolumeChange}
              className="volume-slider"
            />
          </div>

          <div style={{ flexGrow: 1 }}></div> {/* Spacer */}

          {downloadUrl && (
            <button onClick={handleDownload} className="control-btn" title="Download">
              <FaDownload />
            </button>
          )}
          <button onClick={toggleFullscreen} className="control-btn" title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}>
            {isFullscreen ? <AiOutlineFullscreenExit /> : <FaExpand />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomVideoPlayer;