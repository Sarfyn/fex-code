// src/components/ImageCrop.jsx

import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '../lib/cropUtils';

// Style untuk modal cropper
const cropperModalStyle = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    zIndex: 1000,
  },
  content: {
    position: 'relative',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    background: 'var(--color-bg-card)',
    borderRadius: '8px',
    padding: '20px',
    width: '90%',
    maxWidth: '600px',
    height: '70vh',
    display: 'flex',
    flexDirection: 'column',
  },
  cropContainer: {
    position: 'relative',
    flexGrow: 1,
    background: '#333',
  },
  controls: {
    paddingTop: '15px',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
  }
};

export default function ImageCrop({ image, aspect, onCropComplete, onClose }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const onCropChange = useCallback((crop) => {
    setCrop(crop);
  }, []);

  const onZoomChange = useCallback((zoom) => {
    setZoom(zoom);
  }, []);

  const onInternalCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleShowCroppedImage = useCallback(async () => {
    try {
      const croppedImageBlob = await getCroppedImg(image, croppedAreaPixels);
      // Kirim blob (file) kembali ke Settings.jsx
      onCropComplete(croppedImageBlob);
      onClose();
    } catch (e) {
      console.error(e);
    }
  }, [image, croppedAreaPixels, onCropComplete, onClose]);

  return (
    <div style={cropperModalStyle.overlay} onClick={onClose}>
      <div style={cropperModalStyle.content} onClick={(e) => e.stopPropagation()}>
        <h3>Pangkas Gambar</h3>
        <div style={cropperModalStyle.cropContainer}>
          <Cropper
            image={image}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={onCropChange}
            onZoomChange={onZoomChange}
            onCropComplete={onInternalCropComplete}
          />
        </div>
        <div style={cropperModalStyle.controls}>
          <input
            type="range"
            value={zoom}
            min={1}
            max={3}
            step={0.1}
            aria-labelledby="Zoom"
            onChange={(e) => onZoomChange(e.target.value)}
          />
          <button className="form-button secondary" onClick={onClose}>
            Batal
          </button>
          <button className="form-button" onClick={handleShowCroppedImage}>
            Simpan
          </button>
        </div>
      </div>
    </div>
  );
}