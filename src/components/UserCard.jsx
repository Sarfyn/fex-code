// src/components/UserCard.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { optimizeUrl } from '../lib/imageHelper';

export default function UserCard({ profile }) {
  return (
    <Link to={`/user/${profile.id}`} className="user-list-card-link">
      <div className="user-list-card">
        <LazyLoadImage
          src={optimizeUrl(profile.avatar_url, { width: 120 })}
          alt={`${profile.username || 'User'}'s avatar`}
          effect="blur"
          className="user-list-avatar"
        />
        <div className="user-list-info">
          <h4 className="user-list-username">{profile.username || 'Anonymous'}</h4>
          <p className="user-list-bio profile-bio">{profile.bio || 'Tidak ada bio.'}</p>
          
          <span className="user-list-followers">
            {profile.follower_count} Pengikut
          </span>
        </div>
      </div>
    </Link>
  );
}