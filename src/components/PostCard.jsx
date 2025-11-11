// src/components/PostCard.jsx

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { FaEllipsisV, FaTrash, FaFlag } from 'react-icons/fa';
import { MessageSquare } from 'lucide-react';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

import { optimizeUrl } from '../lib/imageHelper';
import MediaGrid from './MediaGrid';
import ConfirmModal from './ConfirmModal';
import ReportModal from './ReportModal';

const UpArrowOutlineSvg = ({ size = 20, className, strokeWidth = 1 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 2 L4 12 h5 v10 h6 V12 h5 L12 2 z" />
  </svg>
);

const DownArrowOutlineSvg = ({ size = 20, className, strokeWidth = 1 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 22 L20 12 h-5 V2 H9 v10 H4 L12 22 z" />
  </svg>
);

export default function PostCard({
  post,
  openMenuId,
  setOpenMenuId,
  onDeleteSuccess,
  onImageClick,
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [currentUpvoteStatus, setCurrentUpvoteStatus] = useState(null);
  const [localLikeCount, setLocalLikeCount] = useState(0);

  const isThisMenuOpen = openMenuId === post.id;
  const toggleMenu = (e) => {
    e.stopPropagation();
    setOpenMenuId(isThisMenuOpen ? null : post.id);
  };

  const {
    id: postId,
    user_id: postUserId,
    caption,
    content,
    media_urls,
    tags,
    created_at,
    profiles: author,
  } = post;

  const isLongContent =
    (content?.length || 0) > 150 || (content || '').split('\n').length > 3;
  const commentCount = post.comments[0]?.count || 0;

  useEffect(() => {
    setLocalLikeCount(post.post_likes[0]?.count || 0);
    const fetchUserVoteStatus = async () => {
      if (!user) return setCurrentUpvoteStatus(null);
      const { data } = await supabase
        .from('post_likes')
        .select('is_upvote')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .maybeSingle();
      setCurrentUpvoteStatus(data ? (data.is_upvote ? 'up' : 'down') : null);
    };
    fetchUserVoteStatus();
  }, [post.post_likes, user, postId]);

  const handleVote = async (type) => {
    if (!user) {
      toast.error('Anda harus login untuk memberi vote!');
      return;
    }
    try {
      // langsung arahkan ke detail post
      navigate(`/post/${postId}`);
    } catch (error) {
      console.error(error);
    }
  };

  const handleCommentClick = () => {
    navigate(`/post/${postId}`);
  };

  const handleDeleteConfirm = () => {
    onDeleteSuccess?.(postId);
    setIsDeleteModalOpen(false);
  };

  const formatCount = (num) => (num >= 1000 ? (num / 1000).toFixed(1) + 'K' : num);

  return (
    <>
      <div className="card">
        {/* --- MENU KEBAB --- */}
        <div className="card-kebab-container" onClick={(e) => e.stopPropagation()}>
          <button className="kebab-button" onClick={toggleMenu}>
            <FaEllipsisV />
          </button>
          <AnimatePresence>
            {isThisMenuOpen && (
              <motion.div
                className="kebab-dropdown"
                initial={{ opacity: 0, y: -5, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -5, scale: 0.95 }}
              >
                <button
                  className="report"
                  onClick={() => {
                    setIsReportModalOpen(true);
                    setOpenMenuId(null);
                  }}
                >
                  <FaFlag size={14} /> Laporkan Postingan
                </button>
                {user && user.id === postUserId && (
                  <button
                    className="delete"
                    onClick={() => {
                      setIsDeleteModalOpen(true);
                      setOpenMenuId(null);
                    }}
                  >
                    <FaTrash size={14} /> Hapus Postingan
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* --- INFO USER --- */}
        <Link to={`/user/${postUserId}`} style={{ textDecoration: 'none', color: 'inherit' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <LazyLoadImage
              src={optimizeUrl(author?.avatar_url, { width: 80 })}
              alt="Avatar"
              effect="blur"
              style={{ width: 40, height: 40, borderRadius: '50%' }}
            />
            <div>
              <h4 style={{ margin: 0, fontWeight: 500 }}>{author?.username || 'Anonymous'}</h4>
              <small style={{ color: 'var(--color-text-subtle)' }}>
                {new Date(created_at).toLocaleString('id-ID')}
              </small>
            </div>
          </div>
        </Link>

        {/* --- KONTEN --- */}
        <Link to={`/post/${postId}`} style={{ textDecoration: 'none', color: 'inherit' }}>
          <h3 class="tebal" style={{ marginTop: '1rem' }}>{caption}</h3>
          <p style={{ whiteSpace: 'pre-wrap', color: 'var(--color-text-main)' }}>{content}</p>
        </Link>

        {/* --- MEDIA --- */}
        <MediaGrid urls={media_urls} onImageClick={() => navigate(`/post/${postId}`)} />

        {/* --- PERBAIKAN DI SINI --- */}
        {tags?.length > 0 && (
          <div className="tag-list">
            {tags.map((tag, i) => (
              <Link key={i} to={`/search?q=${tag}`} className="tag">
                #{tag}
              </Link>
            ))}
          </div>
        )}
        {/* --- AKHIR PERBAIKAN --- */}

        {/* --- AKSI (UP, DOWN, KOMEN) --- */}
        <div className="post-actions-new">
          <div className="vote-buttons">
            <button
              onClick={() => handleVote('up')}
              className={`vote-btn ${currentUpvoteStatus === 'up' ? 'active' : ''}`}
            >
              <UpArrowOutlineSvg size={20} strokeWidth={2} />
            </button>
            <span className="vote-count">{formatCount(localLikeCount)}</span>
            <button
              onClick={() => handleVote('down')}
              className={`vote-btn ${currentUpvoteStatus === 'down' ? 'active' : ''}`}
            >
              <DownArrowOutlineSvg size={20} strokeWidth={2} />
            </button>
          </div>

          <button onClick={handleCommentClick} className="comment-button">
            <MessageSquare size={18} />
            <span className="comment-count">{formatCount(commentCount)}</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onCancel={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Hapus Postingan?"
        message="Yakin ingin menghapus postingan ini?"
      />

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        postId={postId}
        reporterId={user?.id}
      />
    </>
  );
}