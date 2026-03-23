'use client';

import { useState } from 'react';

export default function MockupLibraryPage() {
  const [uploadShape, setUploadShape] = useState('Box');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [modelFile, setModelFile] = useState(null);
  const [featureImage, setFeatureImage] = useState(null);
  const [modelType, setModelType] = useState('3D Model');

  const resetUploadForm = () => {
    setModelFile(null);
    setFeatureImage(null);
    setUploadShape('Box');
    setModelType('3D Model');
    setUploading(false);
    setProgress(0);
  };

  const detectTypeFromFile = (file) => {
    if (!file?.name) return 'File';
    const name = file.name.toLowerCase();

    if (
      name.endsWith('.glb') ||
      name.endsWith('.gltf') ||
      name.endsWith('.obj') ||
      name.endsWith('.fbx') ||
      name.endsWith('.stl')
    ) {
      return '3D Model';
    }

    if (
      name.endsWith('.png') ||
      name.endsWith('.jpg') ||
      name.endsWith('.jpeg') ||
      name.endsWith('.webp') ||
      name.endsWith('.gif')
    ) {
      return 'Image';
    }

    if (name.endsWith('.mp4') || name.endsWith('.mov') || name.endsWith('.webm')) {
      return 'Video';
    }

    if (name.endsWith('.zip') || name.endsWith('.rar') || name.endsWith('.7z')) {
      return 'Archive';
    }

    return 'File';
  };

  const handleModelFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setModelFile(file);
    if (file) {
      setModelType(detectTypeFromFile(file));
    }
  };

  const handleFeatureImageChange = (e) => {
    const file = e.target.files?.[0] || null;
    setFeatureImage(file);
  };

  const handleUpload = async () => {
    if (!modelFile) {
      alert('Please select a model file first.');
      return;
    }

    setUploading(true);
    setProgress(10);

    const formData = new FormData();
    formData.append('file', modelFile);
    formData.append('shape', uploadShape);
    formData.append('type', modelType);

    if (featureImage) {
      formData.append('featureImage', featureImage);
    }

    const interval = setInterval(() => {
      setProgress((prev) => Math.min(prev + 10, 90));
    }, 180);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Upload failed');
      }

      clearInterval(interval);
      setProgress(100);

      setTimeout(() => {
        resetUploadForm();
      }, 500);
    } catch (err) {
      clearInterval(interval);
      console.error('Upload failed', err);
      alert('Upload failed. Please try again.');
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '32px',
        }}
      >
        <h1 className="admin-title">Mockup Library</h1>
      </div>

      <div style={{ marginBottom: '40px' }}>
        <div className="upload-zone" style={{ position: 'relative' }}>
          <div className="upload-icon">☁️</div>

          <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', color: '#f8fafc', textAlign:'center' }}>
            Add New Mockup Template
          </h3>

          <p style={{ margin: 0, color: '#94a3b8', marginBottom: '20px', textAlign:'center' }}>
            Upload model file with optional feature image preview
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px',
              marginBottom: '25px',
            }}
          >
            {/* Shape */}
            <div>
              <label style={{ display: 'block', color: '#cbd5e1', fontWeight: 600, marginBottom: '8px' }}>
                Template Shape
              </label>
              <select
                className="admin-select"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'rgba(15, 23, 42, 0.8)',
                }}
                value={uploadShape}
                onChange={(e) => setUploadShape(e.target.value)}
              >
                <option value="Box">Box</option>
                <option value="Bottle">Bottle</option>
                <option value="Pouch">Pouch</option>
                <option value="Can">Can</option>
                <option value="Jar">Jar</option>
                <option value="Bag">Bag</option>
                <option value="Cup">Cup</option>
                <option value="Other">Other / General</option>
              </select>
            </div>

            {/* Model File */}
            <div>
              <label style={{ display: 'block', color: '#cbd5e1', fontWeight: 600, marginBottom: '8px' }}>
                Model File
              </label>
              <input
                type="file"
                accept=".glb,.gltf,.obj,.fbx,.stl,.zip,.png,.jpg,.jpeg,.webp,.mp4,.mov,.webm"
                onChange={handleModelFileChange}
                disabled={uploading}
                style={{
                  width: '100%',
                  color: '#cbd5e1',
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: '12px',
                  padding: '10px 12px',
                }}
              />
              {modelFile && (
                <div style={{ marginTop: '8px', color: '#94a3b8', fontSize: '13px' }}>
                  Selected: {modelFile.name}
                </div>
              )}
            </div>

            {/* Feature Image */}
            <div>
              <label style={{ display: 'block', color: '#cbd5e1', fontWeight: 600, marginBottom: '8px' }}>
                Feature Image
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFeatureImageChange}
                disabled={uploading}
                style={{
                  width: '100%',
                  color: '#cbd5e1',
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: '12px',
                  padding: '10px 12px',
                }}
              />
              {featureImage && (
                <div style={{ marginTop: '8px', color: '#94a3b8', fontSize: '13px' }}>
                  Selected: {featureImage.name}
                </div>
              )}
            </div>
          </div>

          {/* ✅ CENTER BUTTON FIX */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              marginTop: '10px',
            }}
          >
            <button
              className="admin-btn"
              onClick={handleUpload}
              disabled={uploading || !modelFile}
              style={{
                opacity: uploading || !modelFile ? 0.7 : 1,
                cursor: uploading || !modelFile ? 'not-allowed' : 'pointer',
              }}
            >
              {uploading ? 'Uploading...' : 'Upload Template'}
            </button>

            {(modelFile || featureImage) && (
              <button
                type="button"
                onClick={resetUploadForm}
                disabled={uploading}
                style={{
                  padding: '10px 16px',
                  borderRadius: '12px',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  background: 'transparent',
                  color: '#e2e8f0',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Reset
              </button>
            )}
          </div>

          {uploading && (
            <div className="upload-progress-container">
              <div className="upload-progress-bar">
                <div
                  className="upload-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="upload-status">Uploading {progress}%...</div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}