// src/pages/PostDetail.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

// Lightbox & plugins
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Video from "yet-another-react-lightbox/plugins/video"; // Plugin Video HARUS ada
import "yet-another-react-lightbox/styles.css";

// Icons & animation
import { FaHeart, FaRegHeart, FaRegCommentAlt, FaTrash, FaFlag, FaEllipsisV } from 'react-icons/fa';
import { Download } from 'lucide-react'; 
import { motion, AnimatePresence } from 'framer-motion';
import ReactDOM from "react-dom";

// Components
import CustomVideoPlayer from '../components/CustomVideoPlayer'; 
import MediaGrid from '../components/MediaGrid';
import ConfirmModal from '../components/ConfirmModal';
import ReportModal from '../components/ReportModal';

// Helpers
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { optimizeUrl } from '../lib/imageHelper';

// Cek URL video
const isVideoUrl = (url) => {
  if (!url) return false;
  return url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogv');
};



/* =========================================================
   KOMPONEN: CommentLikeButton
   ========================================================= */
function CommentLikeButton({ comment, currentUserId, postId }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    const fetchLikeStatus = async () => {
      const { data: likeData } = await supabase
        .from('comment_likes')
        .select('*')
        .eq('comment_id', comment.id)
        .eq('user_id', currentUserId || '...')
        .single();
      setLiked(!!likeData);

      const { count } = await supabase
        .from('comment_likes')
        .select('*', { count: 'exact', head: true })
        .eq('comment_id', comment.id);
      setLikeCount(count || 0);
    };
    fetchLikeStatus();
  }, [comment.id, currentUserId]);

  const handleLikeClick = async () => {
    if (!currentUserId) return toast.error('Anda harus login');
    if (liked) {
      await supabase
        .from('comment_likes')
        .delete()
        .eq('comment_id', comment.id)
        .eq('user_id', currentUserId);
      setLiked(false);
      setLikeCount((prev) => prev - 1);
    } else {
      await supabase
        .from('comment_likes')
        .insert({ comment_id: comment.id, user_id: currentUserId });
      setLiked(true);
      setLikeCount((prev) => prev + 1);
    }
  };

  return (
    <button onClick={handleLikeClick} style={likeButtonStyle}>
      {liked ? <FaHeart color="red" /> : <FaRegHeart />} <span style={{ marginLeft: 5 }}>{likeCount}</span>
    </button>
  );
}

/* =========================================================
   KOMPONEN: ReplyItem
   ========================================================= */
function ReplyItem({ reply, postId, currentUserId, onReply, onDeleteSuccess, openMenuId, setOpenMenuId }) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const isThisMenuOpen = openMenuId === reply.id;

  const toggleMenu = (e) => {
    e.stopPropagation();
    setOpenMenuId(isThisMenuOpen ? null : reply.id);
  };

  const handleDeleteComment = async (commentId) => {
    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', currentUserId);
      if (error) throw error;
      toast.success('Balasan dihapus.');
      onDeleteSuccess();
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <>
      <div style={{ ...commentStyle, borderBottom: 'none', paddingTop: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Link to={`/user/${reply.user_id}`} title={`Lihat profil ${reply.author_profile?.username || 'User'}`}>
            <LazyLoadImage
              src={optimizeUrl(reply.author_profile?.avatar_url, { width: 60 })}
              alt="Avatar"
              effect="blur"
              style={{ width: 30, height: 30, borderRadius: '50%' }}
            />
          </Link>
          <Link to={`/user/${reply.user_id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              {reply.author_profile?.username || 'User'}
              {reply.parent_username && (
                <span style={{ color: 'var(--color-text-subtle)', fontWeight: 500, fontSize: '0.9rem' }}>
                  → {reply.parent_username}
                </span>
              )}
            </strong>
          </Link>

          <div className="kebab-container" onClick={(e) => e.stopPropagation()}>
            <button className="kebab-button" onClick={toggleMenu}>
              <FaEllipsisV />
            </button>
            <AnimatePresence>
              {isThisMenuOpen && (
                <motion.div
                  className="kebab-dropdown"
                  initial={{ opacity: 0, y: -5, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -5, scale: 0.95, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                >
                  <button
                    className="report"
                    onClick={() => {
                      setIsReportModalOpen(true);
                      setOpenMenuId(null);
                    }}
                  >
                    <FaFlag size={14} /> Laporkan
                  </button>
                  {currentUserId === reply.user_id && (
                    <button
                      className="delete"
                      onClick={() => {
                        setIsDeleteModalOpen(true);
                        setOpenMenuId(null);
                      }}
                    >
                      <FaTrash size={14} /> Hapus
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <p style={{ marginTop: 8, marginBottom: 8, paddingLeft: 38, whiteSpace: 'pre-wrap' }}>{reply.content}</p>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', paddingLeft: 38 }}>
          <button onClick={() => onReply(reply.author_profile?.username, reply.id)} style={replyButtonStyle}>
            Balas
          </button>
          <CommentLikeButton comment={reply} currentUserId={currentUserId} postId={postId} />
        </div>
      </div>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onCancel={() => setIsDeleteModalOpen(false)}
        onConfirm={() => handleDeleteComment(reply.id)}
        title="Hapus Balasan?"
        message="Apakah Anda yakin ingin menghapus balasan ini?"
      />
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        commentId={reply.id}
        postId={postId}
        reporterId={currentUserId}
      />
    </>
  );
}

/* =========================================================
   KOMPONEN: CommentItem
   ========================================================= */
function CommentItem({
  comment,
  postId,
  currentUserId,
  onReplySuccess,
  onDeleteSuccess,
  openMenuId,
  setOpenMenuId,
}) {
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [replies, setReplies] = useState([]);
  const [showReplies, setShowReplies] = useState(false);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [replyPage, setReplyPage] = useState(1);
  const REPLIES_PER_PAGE = 5;
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [localReplyCount, setLocalReplyCount] = useState(comment.reply_count || 0);

  const isThisMenuOpen = openMenuId === comment.id;

  const toggleMenu = (e) => {
    e.stopPropagation();
    setOpenMenuId(isThisMenuOpen ? null : comment.id);
  };

  useEffect(() => {
    setLocalReplyCount(comment.reply_count || 0);
  }, [comment.reply_count]);

  const fetchReplies = async (page) => {
    if (loadingReplies) return;
    setLoadingReplies(true);
    try {
      const from = (page - 1) * REPLIES_PER_PAGE;
      const to = from + REPLIES_PER_PAGE - 1;
      const { data, error } = await supabase
        .rpc('get_all_replies_with_details', {
          p_parent_id: comment.id,
          p_post_id: postId,
        })
        .range(from, to)
        .order('created_at', { ascending: true });
      if (error) throw error;

      setReplies((prev) => (page === 1 ? data : [...prev, ...data]));
      setReplyPage(page + 1);
    } catch (error) {
      toast.error('Gagal memuat balasan: ' + error.message);
    } finally {
      setLoadingReplies(false);
    }
  };

  const toggleShowReplies = () => {
    if (showReplies) {
      setShowReplies(false);
    } else {
      setShowReplies(true);
      if (replies.length === 0) {
        fetchReplies(1);
      }
    }
  };

  const handleReplySubmit = async (e, parentCommentId) => {
    e.preventDefault();
    if (!replyContent.trim()) return;
    if (!currentUserId) return toast.error('Login dulu');

    try {
      const { data: newReply, error } = await supabase
        .from('comments')
        .insert({
          content: replyContent,
          post_id: postId,
          user_id: currentUserId,
          parent_comment_id: parentCommentId,
        })
        .select(`*, user_id, profiles!user_id (username, avatar_url)`)
        .single();
      if (error) throw error;

      toast.success('Balasan terkirim!');
      setReplyContent('');
      setReplyingTo(null);
      onReplySuccess();
      setLocalReplyCount((prevCount) => prevCount + 1);

      if (showReplies) {
        let parentUsername = '';
        if (parentCommentId === comment.id) {
          parentUsername = comment.profiles?.username || 'User';
        } else {
          const parentInList = replies.find((r) => r.id === parentCommentId);
          parentUsername = parentInList?.author_profile?.username || 'User';
        }
        const newReplyForUI = {
          ...newReply,
          author_profile: newReply.profiles,
          parent_username: parentUsername,
        };
        delete newReplyForUI.profiles;
        setReplies((prevReplies) => [...prevReplies, newReplyForUI]);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', currentUserId);
      if (error) throw error;
      toast.success('Komentar dihapus.');
      onDeleteSuccess();
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <>
      <div style={commentStyle}>
        {/* Header komentar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Link to={`/user/${comment.user_id}`} title={`Lihat profil ${comment.profiles?.username || 'User'}`}>
            <LazyLoadImage
              src={optimizeUrl(comment.profiles?.avatar_url, { width: 60 })}
              alt="Avatar"
              effect="blur"
              style={{ width: 30, height: 30, borderRadius: '50%' }}
            />
          </Link>
          <Link to={`/user/${comment.user_id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            <strong>{comment.profiles?.username || 'User'}</strong>
          </Link>

          {/* Kebab */}
          <div className="kebab-container" onClick={(e) => e.stopPropagation()}>
            <button className="kebab-button" onClick={toggleMenu}>
              <FaEllipsisV />
            </button>
            <AnimatePresence>
              {isThisMenuOpen && (
                <motion.div
                  className="kebab-dropdown"
                  initial={{ opacity: 0, y: -5, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -5, scale: 0.95, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                >
                  <button
                    className="report"
                    onClick={() => {
                      setIsReportModalOpen(true);
                      setOpenMenuId(null);
                    }}
                  >
                    <FaFlag size={14} /> Laporkan
                  </button>
                  {currentUserId === comment.user_id && (
                    <button
                      className="delete"
                      onClick={() => {
                        setIsDeleteModalOpen(true);
                        setOpenMenuId(null);
                      }}
                    >
                      <FaTrash size={14} /> Hapus
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Konten */}
        <p style={{ marginTop: 8, marginBottom: 8, paddingLeft: 38, whiteSpace: 'pre-wrap' }}>{comment.content}</p>

        {/* Aksi */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', paddingLeft: 38 }}>
          <button
            onClick={() => setReplyingTo({ username: comment.profiles?.username, commentId: comment.id })}
            style={replyButtonStyle}
          >
            Balas
          </button>
          <CommentLikeButton comment={comment} currentUserId={currentUserId} postId={postId} />
        </div>

        {/* Lihat balasan */}
        {!showReplies && localReplyCount > 0 && (
          <div style={{ marginLeft: 38, marginTop: 10 }}>
            <button onClick={toggleShowReplies} style={viewRepliesButtonStyle}>
              {`Lihat ${localReplyCount} Balasan`}
            </button>
          </div>
        )}

        {/* Daftar balasan */}
        <AnimatePresence>
          {showReplies && (
            <motion.div
              key="reply-list"
              initial={{ height: 0, opacity: 0, overflow: 'hidden' }}
              animate={{ height: 'auto', opacity: 1, transition: { duration: 0.3, ease: 'easeInOut' } }}
              exit={{ height: 0, opacity: 0, overflow: 'hidden', transition: { duration: 0.3, ease: 'easeInOut' } }}
            >
              <div
                style={{
                  marginTop: 10,
                  marginLeft: 20,
                  borderLeft: '2px solid var(--color-border)',
                  paddingLeft: 10,
                }}
              >
                {replies.map((reply) => (
                  <ReplyItem
                    key={reply.id}
                    reply={reply}
                    postId={postId}
                    currentUserId={currentUserId}
                    onDeleteSuccess={onDeleteSuccess}
                    onReply={(username, commentId) => setReplyingTo({ username, commentId })}
                    openMenuId={openMenuId}
                    setOpenMenuId={setOpenMenuId}
                  />
                ))}
                
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: 10 }}>
                  <div>
                    {replies.length < localReplyCount ? (
                      <button onClick={() => fetchReplies(replyPage)} style={viewRepliesButtonStyle}>
                        Lihat balasan lainnya...
                      </button>
                    ) : (
                      <button onClick={toggleShowReplies} style={viewRepliesButtonStyle}>
                        Sembunyikan Balasan
                      </button>
                    )}
                  </div>
                  <div>
                    {replies.length < localReplyCount && (
                      <button onClick={toggleShowReplies} style={viewRepliesButtonStyle}>
                        Sembunyikan Balasan
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form balas */}
        {replyingTo && (
          <form onSubmit={(e) => handleReplySubmit(e, replyingTo.commentId)} style={{ marginLeft: 38, marginTop: 10 }}>
            <textarea
              className="form-input"
              placeholder={`Membalas ${replyingTo.username || 'User'}...`}
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              style={{ fontSize: '0.9rem', minHeight: 60 }}
              autoFocus
            />
            <button
              className="form-button"
              type="submit"
              style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.8rem', marginTop: 5 }}
            >
              Kirim Balasan
            </button>
          </form>
        )}
      </div>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onCancel={() => setIsDeleteModalOpen(false)}
        onConfirm={() => handleDeleteComment(comment.id)}
        title="Hapus Komentar?"
        message="Apakah Anda yakin ingin menghapus komentar ini? Semua balasan juga akan ikut terhapus."
      />
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        commentId={comment.id}
        postId={postId}
        reporterId={currentUserId}
      />
    </>
  );
}

/* =========================================================
   KOMPONEN: CommentList
   ========================================================= */
function CommentList({
  comments,
  postId,
  currentUserId,
  onReplySuccess,
  onDeleteSuccess,
  openMenuId,
  setOpenMenuId,
}) {
  return (
    <div className="comment-list">
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          postId={postId}
          currentUserId={currentUserId}
          onReplySuccess={onReplySuccess}
          onDeleteSuccess={onDeleteSuccess}
          openMenuId={openMenuId}
          setOpenMenuId={setOpenMenuId}
        />
      ))}
    </div>
  );
}

// Styles
const likeButtonStyle = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: 'var(--color-text-subtle)',
  display: 'flex',
  alignItems: 'center',
  padding: 0,
  fontSize: '0.9rem',
};
const replyButtonStyle = { ...likeButtonStyle, fontWeight: 600 };
const viewRepliesButtonStyle = { ...replyButtonStyle, fontSize: '0.9rem', color: 'var(--color-text-subtle)' };
const commentStyle = { borderBottom: '1px solid var(--color-border)', padding: '1rem 0' };

/* =========================================================
   KOMPONEN UTAMA: PostDetail
   ========================================================= */
export default function PostDetail() {
  const { id: postId } = useParams();
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [postLiked, setPostLiked] = useState(false);
  const [postLikeCount, setPostLikeCount] = useState(0);
  const [commentCount, setCommentCount] = useState(0);
  const [newCommentContent, setNewCommentContent] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openMenuId && !event.target.closest('.kebab-container, .card-kebab-container')) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenuId]);

  const fetchComments = useCallback(async () => {
    if (!postId) return;
    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`*, user_id, profiles!user_id (username, avatar_url)`)
        .eq('post_id', postId)
        .is('parent_comment_id', null)
        .order('created_at', { ascending: true });
      if (error) throw error;

      const commentsWithReplyCount = await Promise.all(
        data.map(async (comment) => {
          const { data: count, error: countError } = await supabase
            .rpc('get_reply_count', { comment_id_input: comment.id });
          if (countError) throw countError;
          return { ...comment, reply_count: count };
        })
      );
      setComments(commentsWithReplyCount);

      const { count, error: totalCountError } = await supabase
        .from('comments')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', postId);
      if (totalCountError) throw totalCountError;
      setCommentCount(count || 0);
    } catch (error) {
      toast.error('Gagal mengambil komentar: ' + error.message);
    }
  }, [postId]);

  const fetchPostLikeStatus = useCallback(async () => {
    if (!postId) return;
    const { count } = await supabase
      .from('post_likes')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', postId);
    setPostLikeCount(count || 0);

    if (user) {
      const { data: likeData } = await supabase
        .from('post_likes')
        .select('*')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .single();
      setPostLiked(!!likeData);
    }
  }, [postId, user]);

  const fetchPost = useCallback(async () => {
    if (!postId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(`*, user_id, profiles!user_id (username, avatar_url)`)
        .eq('id', postId)
        .single();
      if (error) throw error;
      setPost(data);
    } catch (error) {
      toast.error('Gagal mengambil postingan: ' + error.message);
    } finally {
      setLoading(false);
    }
  }, [postId]);

  const handleDownload = (url) => {
    if (url) {
      const link = document.createElement('a');
      link.href = url;
      const filename = url.substring(url.lastIndexOf('/') + 1);
      link.download = filename; 
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('File sedang diunduh!');
    } else {
      toast.error('Gagal mengunduh: URL tidak valid.');
    }
  };

  useEffect(() => {
    fetchPost();
    fetchComments();
    fetchPostLikeStatus();
  }, [fetchPost, fetchComments, fetchPostLikeStatus]);

  const handlePostLikeClick = async () => {
    if (!user) return toast.error('Anda harus login untuk like');
    if (postLiked) {
      await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', user.id);
      setPostLiked(false);
      setPostLikeCount((prev) => prev - 1);
    } else {
      await supabase.from('post_likes').insert({ post_id: post.id, user_id: user.id });
      setPostLiked(true);
      setPostLikeCount((prev) => prev + 1);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newCommentContent.trim()) return;
    if (!user) return toast.error('Anda harus login untuk berkomentar');
    try {
      await supabase.from('comments').insert({
        content: newCommentContent,
        post_id: postId,
        user_id: user.id,
        parent_comment_id: null,
      });
      toast.success('Komentar terkirim!');
      setNewCommentContent('');
      fetchComments();
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (loading) return <div className="container"><p style={{ margin: '15px' }}>Loading postingan...</p></div>;
  if (!post) return <div className="container"><h2>Postingan tidak ditemukan</h2><Link to="/">Kembali ke Beranda</Link></div>;

  const slides = post.media_urls
    ? post.media_urls.map((url) =>
        isVideoUrl(url)
          ? { 
              type: 'video', 
              sources: [{ src: url, type: 'video/mp4' }], 
              width: 1080, 
              height: 1920,
              downloadUrl: url // Kita tetap definisikan ini untuk foto
            }
          : { 
              src: url,
              downloadUrl: url 
            }
      )
    : [];

  const hasMultiple = slides.length > 1;

  return (
    <>
      <div className="container" onClick={() => setOpenMenuId(null)}>
        {/* --- Card Postingan --- */}
        <div className="card">
          <Link
            to={`/user/${post.user_id}`}
            style={{ textDecoration: 'none', color: 'inherit' }}
            title={`Lihat profil ${post.profiles?.username || 'Anonymous'}`}
          >
            <div className="author-info" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <LazyLoadImage
                src={optimizeUrl(post.profiles?.avatar_url, { width: 80 })}
                alt="Avatar"
                effect="blur"
                style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }}
              />
              <div>
                <h4 style={{ margin: 0, fontWeight: 600 }}>{post.profiles?.username || 'Anonymous User'}</h4>
                <small style={{ color: 'var(--color-text-subtle)', display: 'block' }}>
                  {new Date(post.created_at).toLocaleString('id-ID')}
                </small>
              </div>
            </div>
          </Link>

          <h2 className="tebal" style={{ marginTop: '1.5rem', marginBottom: '0' }}>{post.caption}</h2>
          <p style={{ marginTop: '0', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{post.content}</p>

          <MediaGrid
            urls={post.media_urls}
            onImageClick={(index) => {
              setLightboxIndex(index);
              setLightboxOpen(true);
            }}
          />

          {post.tags && post.tags.length > 0 && (
            <div className="tag-list">
              {post.tags.map((tag, index) => (
                <Link key={index} to={`/search?q=${tag}`} className="tag">
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
            <button onClick={handlePostLikeClick} style={likeButtonStyle}>
              {postLiked ? <FaHeart size={20} color="red" /> : <FaRegHeart size={20} />}
              <span style={{ marginLeft: 8, fontSize: '1rem', fontWeight: 600 }}>{postLikeCount} Likes</span>
            </button>
            <div style={{ ...likeButtonStyle, cursor: 'default' }}>
              <FaRegCommentAlt size={18} />
              <span style={{ marginLeft: 8, fontSize: '1rem', fontWeight: 600 }}>{commentCount} Comments</span>
            </div>
          </div>
        </div>

        {/* --- Card Komentar --- */}
        <div className="card">
          <h2>Komentar ({commentCount})</h2>

          <form onSubmit={handleCommentSubmit} style={{ marginBottom: '1.5rem' }}>
            <textarea
              className="form-input"
              placeholder={user ? 'Tulis komentar Anda...' : 'Login untuk berkomentar...'}
              value={newCommentContent}
              onChange={(e) => setNewCommentContent(e.target.value)}
              disabled={!user}
              style={{ minHeight: 80 }}
            />
            <button className="form-button" type="submit" disabled={!user} style={{ width: 'auto', padding: '0.6rem 1.2rem', marginTop: 8 }}>
              Kirim
            </button>
          </form>

          <CommentList
            comments={comments}
            postId={postId}
            currentUserId={user?.id}
            onReplySuccess={fetchComments}
            onDeleteSuccess={fetchComments}
            openMenuId={openMenuId}
            setOpenMenuId={setOpenMenuId}
          />
        </div>
      </div>

      {/* --- KODE LIGHTBOX (PERBAIKAN FINAL) --- */}
{/* LIGHTBOX (biarkan yang ini pakai konfigurasi kamu yang sudah WORK) */}
<Lightbox
  open={lightboxOpen}
  close={() => setLightboxOpen(false)}
  slides={slides}
  index={lightboxIndex}
  plugins={[Zoom]}
  render={{
    // video -> tetap pakai player kustom kamu
    slide: ({ slide }) => {
      if (slide && slide.type === "video") {
        const src = slide.sources && slide.sources[0] ? slide.sources[0].src : undefined;
        return <CustomVideoPlayer slide={slide} downloadUrl={src} isLightbox />;
      }
      return undefined; // gambar: renderer default
    },
    buttonPrev: hasMultiple ? undefined : () => null,
    buttonNext: hasMultiple ? undefined : () => null,
  }}
  carousel={{ finite: true, swipe: hasMultiple }}
  controller={{ closeOnBackdropClick: true, closeOnPullDown: true, keyboardNavigation: hasMultiple }}
  zoom={{ maxZoomPixelRatio: 3, doubleClickDelay: 300 }}
/>

{/* === TOMBOL DOWNLOAD MENGAMBANG (AMAN DI SEMUA VERSI) === */}
{(() => {
  const idxOk = typeof lightboxIndex === "number" && lightboxIndex >= 0 && lightboxIndex < slides.length;
  const cur = idxOk ? slides[lightboxIndex] : null;
  const isImg = cur && cur.type !== "video";
  const url = isImg ? (cur.downloadUrl || cur.src) : null;

  if (!(lightboxOpen && isImg && url)) return null;

  return (
    <button
      type="button"
      title="Download Gambar"
      onClick={() => handleDownload(url)}
      className="tombol_download"

    >
      {/* ikon download minimal */}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
           stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
    </button>
  );
})()}

      {/* --- AKHIR KODE LIGHTBOX --- */}
    </>
  );
}