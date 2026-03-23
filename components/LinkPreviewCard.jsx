'use client';

import Image from 'next/image';
import './LinkPreviewCard.css';

const LinkPreviewCard = ({
  url,
  image,
  title,
  description,
  domain,
  onClick,
  className = ''
}) => {
  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (url) {
      window.open(url, '_blank');
    }
  };

  return (
    <div className={`link-preview-container ${className}`}>
      {url && (
        <div className="link-preview-url">
          <span className="link-url-text">{url}</span>
        </div>
      )}
      <div className="link-preview-card" onClick={handleClick}>
        <div className="link-preview-image">
          {image ? (
            <Image
              src={image}
              alt={title || 'Preview'}
              width={120}
              height={120}
              style={{ objectFit: 'cover' }}
            />
          ) : (
            <div className="link-preview-placeholder">
              <span>🔗</span>
            </div>
          )}
        </div>
        <div className="link-preview-details">
          <h3 className="link-preview-title">{title || 'Untitled'}</h3>
          {description && (
            <p className="link-preview-description">{description}</p>
          )}
          {domain && (
            <span className="link-preview-domain">{domain}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default LinkPreviewCard;