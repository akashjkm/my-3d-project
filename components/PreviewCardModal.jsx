'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import './PreviewCardModal.css';

const PreviewCardModal = ({ isOpen, onClose, data }) => {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { title, image, description, link, source } = data || {};

  return (
    <div className="preview-modal-overlay" onClick={onClose}>
      <div className="preview-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="preview-card" onClick={() => window.open(link, '_blank')}>
          <div className="preview-image">
            <Image src={image} alt={title} width={120} height={120} />
          </div>
          <div className="preview-details">
            <h3 className="preview-title">{title}</h3>
            <p className="preview-description">{description}</p>
            <span className="preview-source">{source}</span>
          </div>
        </div>
        <button className="preview-close-btn" onClick={onClose}>×</button>
      </div>
    </div>
  );
};

export default PreviewCardModal;