'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

function getShapeIcon(shape) {
  switch ((shape || '').toLowerCase()) {
    case 'box':
      return '📦';
    case 'bottle':
      return '🍾';
    case 'pouch':
      return '🛍️';
    case 'can':
      return '🥫';
    case 'jar':
      return '🫙';
    case 'cup':
      return '🥤';
    case 'bag':
      return '👜';
    default:
      return '🧊';
  }
}

function getTypeLabel(model) {
  if (model?.type) return model.type;

  const name = (model?.name || '').toLowerCase();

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

  if (
    name.endsWith('.mp4') ||
    name.endsWith('.mov') ||
    name.endsWith('.webm')
  ) {
    return 'Video';
  }

  return 'File';
}

function getThumbnail(model) {
  if (model?.thumbnail) {
    return `/uploads/${encodeURIComponent(model.thumbnail)}`;
  }

  const type = getTypeLabel(model);
  if (type === 'Image' && model?.name) {
    return `/uploads/${encodeURIComponent(model.name)}`;
  }

  return null;
}

export default function ModelsPage() {
  const router = useRouter();

  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const [uploadShape, setUploadShape] = useState('Box');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [modelFile, setModelFile] = useState(null);
  const [featureImage, setFeatureImage] = useState(null);
  const [modelType, setModelType] = useState('3D Model');

  const fetchModels = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/files');
      const data = await res.json();
      setModels(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch models', err);
      setModels([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && showUploadModal && !uploading) {
        closeUploadModal();
      }
    };

    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showUploadModal, uploading]);

  const resetUploadForm = () => {
    setModelFile(null);
    setFeatureImage(null);
    setUploadShape('Box');
    setModelType('3D Model');
    setUploading(false);
    setProgress(0);

    const modelInput = document.getElementById('model-file-input');
    const featureInput = document.getElementById('feature-image-input');

    if (modelInput) modelInput.value = '';
    if (featureInput) featureInput.value = '';
  };

  const openUploadModal = () => {
    setShowUploadModal(true);
  };

  const closeUploadModal = () => {
    if (uploading) return;
    setShowUploadModal(false);
    resetUploadForm();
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

    if (
      name.endsWith('.mp4') ||
      name.endsWith('.mov') ||
      name.endsWith('.webm')
    ) {
      return 'Video';
    }

    if (
      name.endsWith('.zip') ||
      name.endsWith('.rar') ||
      name.endsWith('.7z')
    ) {
      return 'Archive';
    }

    return 'File';
  };

  const handleModelFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setModelFile(file);

    if (file) {
      setModelType(detectTypeFromFile(file));
    } else {
      setModelType('3D Model');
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

      await fetchModels();

      setTimeout(() => {
        resetUploadForm();
        setShowUploadModal(false);
      }, 450);
    } catch (err) {
      clearInterval(interval);
      console.error('Upload failed', err);
      alert('Upload failed. Please try again.');
      setUploading(false);
      setProgress(0);
    }
  };

  const handleDeleteModel = async (model) => {
  const ok = window.confirm(`Delete "${model.name}"?`);
  if (!ok) return;

  try {
    console.log('Deleting model:', model);
    console.log('Deleting id:', model?.id);

    setDeletingId(model.id);

    const res = await fetch(`/api/files?id=${encodeURIComponent(model.id)}`, {
      method: 'DELETE',
    });

    const rawText = await res.text();

    console.log('Delete status:', res.status);
    console.log('Delete raw response:', rawText);

    let data = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch (e) {
      console.log('Response is not JSON');
    }

    if (!res.ok) {
      throw new Error(data?.error || rawText || 'Delete failed');
    }

    setModels((prev) => prev.filter((item) => item.id !== model.id));

    if (selectedModel?.id === model.id) {
      setSelectedModel(null);
    }
  } catch (err) {
    console.error('Failed to delete model', err);
    alert(err.message || 'Delete failed. Please try again.');
  } finally {
    setDeletingId(null);
  }
};
  return (
    <div style={{ width: '100%', padding: '4px 2px 8px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          marginBottom: '26px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1
            className="admin-title"
            style={{

              marginBottom: '8px',
              fontSize: '38px',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: '#ffffff',
            }}
          >
            Models
          </h1>
          <p
            style={{
              margin: 0,
              color: '#8ea3c7',
              fontSize: '15px',
              lineHeight: 1.6,
            }}
          >
            Manage your available 3D model templates in a cleaner and more organized view.
          </p>
        </div>

        <button
          type="button"
          onClick={openUploadModal}
          style={{
            border: 'none',
            borderRadius: '16px',
            padding: '13px 20px',
            fontWeight: 800,
            cursor: 'pointer',
            color: '#fff',
            fontSize: '14px',
            background: 'linear-gradient(135deg, #4f7cff 0%, #7c4dff 100%)',
            boxShadow: '0 14px 36px rgba(79,124,255,0.30)',
          }}
        >
          + Add Model
        </button>
      </div>

      {loading ? (
        <div
          style={{
            padding: '56px 0',
            color: '#94a3b8',
            fontSize: '15px',
          }}
        >
          Loading models...
        </div>
      ) : models.length === 0 ? (
        <div
          style={{
            padding: '56px 0',
            color: '#94a3b8',
            fontSize: '15px',
          }}
        >
          No models found yet.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '22px',
          }}
        >
          {models.map((model) => {
            const thumb = getThumbnail(model);

            return (
              <div
                key={model.id}
                style={{
                  borderRadius: '22px',
                  overflow: 'hidden',
                  border: '1px solid rgba(59,130,246,0.20)',
                  background:
                    'linear-gradient(180deg, rgba(8,18,47,0.98) 0%, rgba(4,10,26,1) 100%)',
                  boxShadow:
                    '0 20px 42px rgba(0,0,0,0.30), inset 0 1px 0 rgba(255,255,255,0.03)',
                  transition: 'transform 0.18s ease, box-shadow 0.18s ease',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    minHeight: '160px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderBottom: '1px solid rgba(148,163,184,0.10)',
                    background:
                      'radial-gradient(circle at 50% 20%, rgba(45,90,255,0.30) 0%, rgba(5,13,34,0.96) 72%)',
                    padding: '22px',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: '14px',
                      borderRadius: '18px',
                      background:
                        'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
                      pointerEvents: 'none',
                    }}
                  />

                  {thumb ? (
                    <img
                      src={thumb}
                      alt={model.name}
                      style={{
                        position: 'relative',
                        zIndex: 1,
                        maxWidth: '100%',
                        maxHeight: '98px',
                        objectFit: 'contain',
                        borderRadius: '12px',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        position: 'relative',
                        zIndex: 1,
                        fontSize: '46px',
                        filter: 'drop-shadow(0 12px 30px rgba(0,0,0,0.22))',
                      }}
                    >
                      {getShapeIcon(model.shape)}
                    </div>
                  )}
                </div>

                <div style={{ padding: '16px 16px 15px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '10px',
                      marginBottom: '10px',
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        color: '#ffffff',
                        fontSize: '14px',
                        fontWeight: 700,
                        lineHeight: 1.45,
                        wordBreak: 'break-word',
                        flex: 1,
                        minHeight: '40px',
                      }}
                    >
                      {model.name}
                    </h3>

                    <span
                      style={{
                        flexShrink: 0,
                        fontSize: '10px',
                        padding: '5px 9px',
                        borderRadius: '999px',
                        color: '#d7ddff',
                        border: '1px solid rgba(99,102,241,0.30)',
                        background: 'rgba(99,102,241,0.14)',
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {model.shape || 'General'}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: '0 0 15px 0',
                      color: '#8fb2ff',
                      fontSize: '12px',
                      lineHeight: 1.6,
                      minHeight: '38px',
                    }}
                  >
                    {getTypeLabel(model)} template ready for customization
                  </p>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr auto',
                      gap: '10px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => router.push(`/editor?id=${model.id}`)}
                      style={{
                        border: 'none',
                        borderRadius: '12px',
                        background:
                          'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                        color: '#fff',
                        fontWeight: 800,
                        padding: '11px 12px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        boxShadow: '0 10px 24px rgba(37,99,235,0.24)',
                      }}
                    >
                      Customize
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedModel(model)}
                      style={{
                        borderRadius: '12px',
                        background: 'rgba(255,255,255,0.02)',
                        color: '#ffffff',
                        fontWeight: 700,
                        padding: '11px 12px',
                        cursor: 'pointer',
                        border: '1px solid rgba(148,163,184,0.18)',
                        fontSize: '12px',
                      }}
                    >
                      Details
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteModel(model)}
                      disabled={deletingId === model.id}
                      style={{
                        width: '40px',
                        minWidth: '40px',
                        borderRadius: '12px',
                        background: 'rgba(127,29,29,0.18)',
                        color: '#fca5a5',
                        border: '1px solid rgba(239,68,68,0.28)',
                        fontWeight: 800,
                        cursor: deletingId === model.id ? 'not-allowed' : 'pointer',
                        opacity: deletingId === model.id ? 0.6 : 1,
                        fontSize: '16px',
                      }}
                    >
                      {deletingId === model.id ? '...' : '✕'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showUploadModal && (
        <div
          onClick={closeUploadModal}
          style={{
            position: 'fixed',
            inset: 0,
            background:
              'radial-gradient(circle at top, rgba(37,99,235,0.16), rgba(2,6,23,0.82) 45%, rgba(2,6,23,0.92) 100%)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '24px',
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '980px',
              borderRadius: '28px',
              overflow: 'hidden',
              border: '1px solid rgba(148,163,184,0.16)',
              background:
                'linear-gradient(180deg, rgba(7,16,39,0.96) 0%, rgba(5,12,30,0.98) 100%)',
              boxShadow:
                '0 30px 90px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.04)',
            }}
          >
            <div
              style={{
                padding: '26px 28px 18px',
                borderBottom: '1px solid rgba(148,163,184,0.08)',
                background:
                  'linear-gradient(180deg, rgba(16,29,66,0.68) 0%, rgba(7,16,39,0.18) 100%)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                  <div
                    style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px',
                      background:
                        'linear-gradient(135deg, rgba(79,124,255,0.22) 0%, rgba(124,77,255,0.18) 100%)',
                      border: '1px solid rgba(99,102,241,0.24)',
                    }}
                  >
                    ☁️
                  </div>

                  <div>
                    <h2
                      style={{
                        margin: 0,
                        color: '#fff',
                        fontSize: '24px',
                        fontWeight: 800,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      Add New Mockup Template
                    </h2>
                    <p
                      style={{
                        margin: '8px 0 0 0',
                        color: '#94a3b8',
                        fontSize: '14px',
                        lineHeight: 1.5,
                      }}
                    >
                      Upload a 3D model and optional preview image for your mockup library.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeUploadModal}
                  disabled={uploading}
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    border: '1px solid rgba(148,163,184,0.14)',
                    background: 'rgba(255,255,255,0.02)',
                    color: '#94a3b8',
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    fontSize: '20px',
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            <div style={{ padding: '24px 28px 28px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '16px',
                }}
              >
                <div
                  style={{
                    borderRadius: '18px',
                    border: '1px solid rgba(148,163,184,0.08)',
                    background: 'rgba(255,255,255,0.02)',
                    padding: '16px',
                  }}
                >
                  <label
                    style={{
                      display: 'block',
                      color: '#e2e8f0',
                      fontSize: '13px',
                      fontWeight: 700,
                      marginBottom: '10px',
                    }}
                  >
                    Template Shape
                  </label>

                  <select
                    className="admin-select"
                    value={uploadShape}
                    onChange={(e) => setUploadShape(e.target.value)}
                    disabled={uploading}
                    style={{
                      width: '100%',
                      padding: '13px 14px',
                      borderRadius: '12px',
                      background: '#081327',
                      color: '#fff',
                      border: '1px solid rgba(148,163,184,0.16)',
                      outline: 'none',
                    }}
                  >
                    <option value="Box">Box</option>
                    <option value="Bottle">Bottle</option>
                    <option value="Pouch">Pouch</option>
                    <option value="Can">Can</option>
                    <option value="Jar">Jar</option>
                    <option value="Bag">Bag</option>
                    <option value="Cup">Cup</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div
                  style={{
                    borderRadius: '18px',
                    border: '1px solid rgba(148,163,184,0.08)',
                    background: 'rgba(255,255,255,0.02)',
                    padding: '16px',
                  }}
                >
                  <label
                    style={{
                      display: 'block',
                      color: '#e2e8f0',
                      fontSize: '13px',
                      fontWeight: 700,
                      marginBottom: '10px',
                    }}
                  >
                    Model File
                  </label>

                  <input
                    id="model-file-input"
                    type="file"
                    accept=".glb,.gltf,.obj,.fbx,.stl,.zip,.png,.jpg,.jpeg,.webp,.mp4,.mov,.webm"
                    onChange={handleModelFileChange}
                    disabled={uploading}
                    style={{
                      width: '100%',
                      color: '#cbd5e1',
                      background: '#081327',
                      border: '1px solid rgba(148,163,184,0.16)',
                      borderRadius: '12px',
                      padding: '12px 12px',
                    }}
                  />
                </div>

                <div
                  style={{
                    borderRadius: '18px',
                    border: '1px solid rgba(148,163,184,0.08)',
                    background: 'rgba(255,255,255,0.02)',
                    padding: '16px',
                  }}
                >
                  <label
                    style={{
                      display: 'block',
                      color: '#e2e8f0',
                      fontSize: '13px',
                      fontWeight: 700,
                      marginBottom: '10px',
                    }}
                  >
                    Feature Image
                  </label>

                  <input
                    id="feature-image-input"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFeatureImageChange}
                    disabled={uploading}
                    style={{
                      width: '100%',
                      color: '#cbd5e1',
                      background: '#081327',
                      border: '1px solid rgba(148,163,184,0.16)',
                      borderRadius: '12px',
                      padding: '12px 12px',
                    }}
                  />
                </div>
              </div>

              {(modelFile || featureImage) && (
                <div
                  style={{
                    marginTop: '18px',
                    padding: '14px 16px',
                    borderRadius: '16px',
                    border: '1px solid rgba(148,163,184,0.08)',
                    background: 'rgba(255,255,255,0.025)',
                    display: 'grid',
                    gap: '8px',
                  }}
                >
                  {modelFile && (
                    <div style={{ color: '#cbd5e1', fontSize: '13px', wordBreak: 'break-word' }}>
                      <strong style={{ color: '#fff' }}>Model:</strong> {modelFile.name}
                    </div>
                  )}
                  {featureImage && (
                    <div style={{ color: '#cbd5e1', fontSize: '13px', wordBreak: 'break-word' }}>
                      <strong style={{ color: '#fff' }}>Feature Image:</strong> {featureImage.name}
                    </div>
                  )}
                  {modelType && modelFile && (
                    <div style={{ color: '#93c5fd', fontSize: '13px' }}>
                      Detected type: {modelType}
                    </div>
                  )}
                </div>
              )}

              {uploading && (
                <div style={{ marginTop: '18px' }}>
                  <div
                    style={{
                      width: '100%',
                      height: '10px',
                      borderRadius: '999px',
                      background: 'rgba(148,163,184,0.12)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${progress}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background:
                          'linear-gradient(135deg, #4f7cff 0%, #7c4dff 100%)',
                        transition: 'width 0.2s ease',
                      }}
                    />
                  </div>
                  <div
                    style={{
                      marginTop: '10px',
                      color: '#94a3b8',
                      fontSize: '13px',
                      textAlign: 'center',
                    }}
                  >
                    Uploading {progress}%...
                  </div>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                  marginTop: '22px',
                  paddingTop: '18px',
                  borderTop: '1px solid rgba(148,163,184,0.08)',
                }}
              >
                <button
                  type="button"
                  onClick={closeUploadModal}
                  disabled={uploading}
                  style={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148,163,184,0.18)',
                    background: 'rgba(255,255,255,0.02)',
                    color: '#e2e8f0',
                    padding: '12px 18px',
                    fontWeight: 700,
                    cursor: uploading ? 'not-allowed' : 'pointer',
                  }}
                >
                  Cancel
                </button>

                {(modelFile || featureImage) && (
                  <button
                    type="button"
                    onClick={resetUploadForm}
                    disabled={uploading}
                    style={{
                      borderRadius: '12px',
                      border: '1px solid rgba(148,163,184,0.18)',
                      background: 'transparent',
                      color: '#e2e8f0',
                      padding: '12px 18px',
                      fontWeight: 700,
                      cursor: uploading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Reset
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={uploading || !modelFile}
                  style={{
                    border: 'none',
                    borderRadius: '12px',
                    padding: '12px 22px',
                    fontWeight: 800,
                    cursor: uploading || !modelFile ? 'not-allowed' : 'pointer',
                    color: '#fff',
                    background: 'linear-gradient(135deg, #4f7cff 0%, #7c4dff 100%)',
                    boxShadow: '0 14px 35px rgba(79,124,255,0.26)',
                    opacity: uploading || !modelFile ? 0.7 : 1,
                  }}
                >
                  {uploading ? `Uploading ${progress}%...` : 'Upload Template'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedModel && (
        <div
          onClick={() => setSelectedModel(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 23, 0.72)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px',
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '560px',
              borderRadius: '24px',
              background:
                'linear-gradient(180deg, rgba(12,23,51,0.98) 0%, rgba(7,14,34,0.98) 100%)',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
              padding: '22px',
              color: '#fff',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '18px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '22px' }}>Model Details</h2>

              <button
                type="button"
                onClick={() => setSelectedModel(null)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: '20px',
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gap: '14px',
                color: '#cbd5e1',
                fontSize: '15px',
              }}
            >
              <div>
                <strong style={{ color: '#fff' }}>Name:</strong> {selectedModel.name || '-'}
              </div>
              <div>
                <strong style={{ color: '#fff' }}>Shape:</strong> {selectedModel.shape || 'General'}
              </div>
              <div>
                <strong style={{ color: '#fff' }}>Type:</strong> {getTypeLabel(selectedModel)}
              </div>
              <div>
                <strong style={{ color: '#fff' }}>ID:</strong> {selectedModel.id || '-'}
              </div>
              {selectedModel.thumbnail && (
                <div>
                  <strong style={{ color: '#fff' }}>Thumbnail:</strong> {selectedModel.thumbnail}
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '12px',
                marginTop: '24px',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedModel(null);
                  router.push(`/editor?id=${selectedModel.id}`);
                }}
                style={{
                  border: 'none',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  color: '#fff',
                  fontWeight: 700,
                  padding: '12px 18px',
                  cursor: 'pointer',
                }}
              >
                Open in Editor
              </button>

              <button
                type="button"
                onClick={() => setSelectedModel(null)}
                style={{
                  borderRadius: '12px',
                  background: 'transparent',
                  color: '#fff',
                  fontWeight: 700,
                  padding: '12px 18px',
                  cursor: 'pointer',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}