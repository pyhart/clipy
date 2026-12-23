import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  Download,
  Pause,
  Play,
  RotateCcw,
  Save,
  Scissors,
  Sparkles,
  Upload,
  Volume2,
  VolumeX
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatTime, stateLabelText } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const BAR_HEIGHTS = Array.from({ length: 64 }, (_, i) =>
  Math.round(22 + Math.abs(Math.sin(i * 0.52) * Math.cos(i * 0.19)) * 66)
);

export function StudioPage() {
  const { user, activeWorkspace } = useAuth();
  const { sseTick } = useOutletContext() || {};
  const { push } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const videoRef = useRef(null);
  const trackRef = useRef(null);
  const uploadRef = useRef(null);
  const dragModeRef = useRef(null);

  const [sources, setSources] = useState([]);
  const [sourceId, setSourceId] = useState(searchParams.get('source') || '');
  const [editingClipId, setEditingClipId] = useState(searchParams.get('clip') || '');
  const [sourceClips, setSourceClips] = useState([]);

  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(10);
  const [aspectRatio, setAspectRatio] = useState(user?.defaultAspect || 'original');
  const [outputFormat, setOutputFormat] = useState(user?.defaultFormat || 'mp4');
  const [quality, setQuality] = useState(user?.defaultQuality || 'high');
  const [speed, setSpeed] = useState(1);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [muteAudio, setMuteAudio] = useState(false);
  const [notes, setNotes] = useState('');

  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [creatingSample, setCreatingSample] = useState(false);

  const activeSource = useMemo(
    () => sources.find((s) => s.id === sourceId) || null,
    [sources, sourceId]
  );

  const loadSources = useCallback(async () => {
    try {
      const data = await apiRequest('/api/sources');
      const list = data.sources || [];
      setSources(list);
      setSourceId((prev) => {
        if (prev && list.some((s) => s.id === prev)) return prev;
        return list[0]?.id || '';
      });
    } catch {}
  }, []);

  const loadSourceClips = useCallback(async (sid) => {
    if (!sid) {
      setSourceClips([]);
      return;
    }
    try {
      const data = await apiRequest(`/api/clips?sourceId=${encodeURIComponent(sid)}`);
      setSourceClips(data.clips || []);
    } catch {}
  }, []);

  useEffect(() => {
    loadSources();
  }, [loadSources, activeWorkspace?.id]);

  useEffect(() => {
    loadSourceClips(sourceId);
  }, [loadSourceClips, sourceId, sseTick]);

  // Load clip if ?clip=... is present
  useEffect(() => {
    const cid = searchParams.get('clip');
    if (!cid) return;
    apiRequest(`/api/clips/${cid}`)
      .then(({ clip }) => {
        if (!clip) return;
        setEditingClipId(clip.id);
        setSourceId(clip.sourceId);
        setTitle(clip.title);
        setStartTime(clip.startTime);
        setEndTime(clip.endTime);
        setAspectRatio(clip.aspectRatio);
        setOutputFormat(clip.outputFormat);
        setQuality(clip.quality);
        setSpeed(clip.speed);
        setFadeIn(clip.fadeIn);
        setFadeOut(clip.fadeOut);
        setMuteAudio(clip.muteAudio);
        setNotes(clip.notes || '');
      })
      .catch(() => {});
  }, [searchParams]);

  // Reset trim range when switching source
  const handleSelectSource = (sid) => {
    setSourceId(sid);
    setEditingClipId('');
    setTitle('');
    setSearchParams(sid ? { source: sid } : {});
  };

  const onLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    const d = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : (activeSource?.duration || 0);
    setDuration(d);
    if (!editingClipId) {
      setStartTime(0);
      setEndTime(Math.min(d || 10, 10));
      if (!title && activeSource) {
        setTitle(`${activeSource.title} clip`);
      }
    }
  };

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      if (v.currentTime < startTime || v.currentTime >= endTime) {
        v.currentTime = startTime;
      }
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [startTime, endTime]);

  // Keyboard shortcuts: Space (play/pause), I (set in), O (set out), Left/Right (seek)
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      if (!videoRef.current || !duration) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === 'i') {
        const t = Math.min(videoRef.current.currentTime, Math.max(0, endTime - 0.1));
        setStartTime(Math.round(t * 100) / 100);
      } else if (e.key.toLowerCase() === 'o') {
        const t = Math.max(videoRef.current.currentTime, startTime + 0.1);
        setEndTime(Math.round(Math.min(duration, t) * 100) / 100);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [duration, startTime, endTime, togglePlay]);

  // Dragging handles on timeline
  const timeFromPointer = (clientX) => {
    const el = trackRef.current;
    if (!el || !duration) return 0;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return Math.round(pct * duration * 100) / 100;
  };

  useEffect(() => {
    const onMove = (e) => {
      const mode = dragModeRef.current;
      if (!mode) return;
      const t = timeFromPointer(e.clientX);
      if (mode === 'start') {
        setStartTime(Math.min(t, Math.max(0, endTime - 0.2)));
      } else if (mode === 'end') {
        setEndTime(Math.max(t, Math.min(duration, startTime + 0.2)));
      } else if (mode === 'scrub') {
        setCurrentTime(t);
        if (videoRef.current) videoRef.current.currentTime = t;
      }
    };
    const onUp = () => {
      dragModeRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('video', file);
      fd.append('title', file.name.replace(/\.[^.]+$/, ''));
      const data = await apiRequest('/api/sources/upload', { method: 'POST', body: fd });
      await loadSources();
      handleSelectSource(data.source.id);
      push('Video uploaded');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleGenerateSample = async () => {
    setCreatingSample(true);
    try {
      const data = await apiRequest('/api/sources/sample', {
        method: 'POST',
        body: { title: 'Sample studio video', duration: 24 }
      });
      await loadSources();
      handleSelectSource(data.source.id);
      push('Sample video created');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setCreatingSample(false);
    }
  };

  const saveOrRender = async (renderNow) => {
    if (!activeSource) return;
    setBusy(true);
    const payload = {
      sourceId: activeSource.id,
      title: title.trim() || `${activeSource.title} clip`,
      startTime,
      endTime,
      aspectRatio,
      outputFormat,
      quality,
      speed,
      fadeIn,
      fadeOut,
      muteAudio,
      notes,
      renderNow
    };
    try {
      if (editingClipId) {
        await apiRequest(`/api/clips/${editingClipId}`, { method: 'PATCH', body: payload });
      } else {
        const res = await apiRequest('/api/clips', { method: 'POST', body: payload });
        setEditingClipId(res.clip.id);
      }
      push(renderNow ? 'Render queued' : 'Clip saved');
      loadSourceClips(activeSource.id);
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const resetForm = () => {
    setEditingClipId('');
    setTitle(activeSource ? `${activeSource.title} clip` : '');
    setStartTime(0);
    setEndTime(Math.min(duration || 10, 10));
    setAspectRatio(user?.defaultAspect || 'original');
    setOutputFormat(user?.defaultFormat || 'mp4');
    setQuality(user?.defaultQuality || 'high');
    setSpeed(1);
    setFadeIn(0);
    setFadeOut(0);
    setMuteAudio(false);
    setNotes('');
    setSearchParams(activeSource ? { source: activeSource.id } : {});
  };

  const startPct = duration > 0 ? (startTime / duration) * 100 : 0;
  const widthPct = duration > 0 ? Math.max(1, ((endTime - startTime) / duration) * 100) : 0;
  const playheadPct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const outputDuration = Math.max(0, (endTime - startTime) / (speed || 1));

  if (!activeSource) {
    return (
      <div className="dropzone" style={{ padding: '72px 24px' }}>
        <Scissors size={32} strokeWidth={1.6} />
        <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--ink)' }}>Select or upload a video to clip</div>
        <div className="row-wrap" style={{ justifyContent: 'center' }}>
          <input
            ref={uploadRef}
            type="file"
            accept="video/*"
            hidden
            onChange={(e) => handleUpload(e.target.files?.[0])}
          />
          <button type="button" className="btn btn-primary" disabled={uploading} onClick={() => uploadRef.current?.click()}>
            <Upload size={15} />
            <span>{uploading ? 'Uploading...' : 'Upload video'}</span>
          </button>
          <button type="button" className="btn btn-secondary" disabled={creatingSample} onClick={handleGenerateSample}>
            <Sparkles size={15} />
            <span>{creatingSample ? 'Generating...' : 'Generate sample'}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="row-between">
        <div className="row" style={{ flex: 1, minWidth: 240, maxWidth: 460 }}>
          <select
            className="select"
            value={sourceId}
            onChange={(e) => handleSelectSource(e.target.value)}
            aria-label="Source video"
          >
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
        <div className="row-wrap">
          <input
            ref={uploadRef}
            type="file"
            accept="video/*"
            hidden
            onChange={(e) => handleUpload(e.target.files?.[0])}
          />
          <button type="button" className="btn btn-secondary btn-sm" disabled={uploading} onClick={() => uploadRef.current?.click()}>
            <Upload size={14} />
            <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
            <RotateCcw size={14} />
            <span>New range</span>
          </button>
        </div>
      </div>

      <div className="studio-grid">
        <div>
          <div className="video-stage">
            <video
              key={activeSource.id}
              ref={videoRef}
              src={activeSource.streamUrl}
              playsInline
              onLoadedMetadata={onLoadedMetadata}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onTimeUpdate={() => {
                const v = videoRef.current;
                if (!v) return;
                setCurrentTime(v.currentTime);
                if (!v.paused && endTime > startTime && v.currentTime >= endTime) {
                  v.pause();
                }
              }}
            />
          </div>

          <div className="transport-bar">
            <div className="row">
              <button type="button" className="btn btn-primary btn-sm" onClick={togglePlay}>
                {playing ? <Pause size={14} /> : <Play size={14} />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const t = Math.min(currentTime, Math.max(0, endTime - 0.1));
                  setStartTime(Math.round(t * 100) / 100);
                }}
              >
                Set In (I)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const t = Math.max(currentTime, startTime + 0.1);
                  setEndTime(Math.round(Math.min(duration || t, t) * 100) / 100);
                }}
              >
                Set Out (O)
              </button>
            </div>
            <div className="timecode">
              {formatTime(currentTime)} / {formatTime(duration)}
            </div>
          </div>

          <div className="timeline-box">
            <div className="timeline-ruler">
              <span>{formatTime(0)}</span>
              <span>{formatTime(duration * 0.25)}</span>
              <span>{formatTime(duration * 0.5)}</span>
              <span>{formatTime(duration * 0.75)}</span>
              <span>{formatTime(duration)}</span>
            </div>

            <div
              ref={trackRef}
              className="timeline-track"
              onPointerDown={(e) => {
                if (e.target.dataset.handle) return;
                dragModeRef.current = 'scrub';
                const t = timeFromPointer(e.clientX);
                setCurrentTime(t);
                if (videoRef.current) videoRef.current.currentTime = t;
              }}
            >
              <div className="timeline-bars" aria-hidden="true">
                {BAR_HEIGHTS.map((h, i) => (
                  <i key={i} style={{ height: `${h}%` }} />
                ))}
              </div>

              <div
                className="timeline-selection"
                style={{ left: `${startPct}%`, width: `${widthPct}%` }}
              >
                <div
                  className="timeline-handle start"
                  data-handle="start"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    dragModeRef.current = 'start';
                  }}
                />
                <div
                  className="timeline-handle end"
                  data-handle="end"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    dragModeRef.current = 'end';
                  }}
                />
              </div>

              <div className="timeline-playhead" style={{ left: `${playheadPct}%` }} />
            </div>

            <div className="row-between" style={{ marginTop: 10, fontSize: 12.5 }}>
              <span className="muted">In: <strong style={{ color: 'var(--ink)' }}>{formatTime(startTime)}</strong></span>
              <span className="muted">Selected: <strong style={{ color: 'var(--ink)' }}>{formatTime(endTime - startTime)}</strong> (Output {formatTime(outputDuration)})</span>
              <span className="muted">Out: <strong style={{ color: 'var(--ink)' }}>{formatTime(endTime)}</strong></span>
            </div>
          </div>

          {sourceClips.length > 0 && (
            <div className="panel" style={{ marginTop: 18 }}>
              <div className="panel-head">
                <h3>Clips from this source ({sourceClips.length})</h3>
                <Link to="/app/clips" className="btn btn-ghost btn-sm">View all</Link>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Range</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sourceClips.map((c) => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 600, color: 'var(--ink)' }}>{c.title}</td>
                        <td className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatTime(c.startTime)} - {formatTime(c.endTime)}
                        </td>
                        <td>
                          <span className={`state-label ${c.status}`}>
                            <span className="state-dot" />
                            {stateLabelText(c.status)}
                            {(c.status === 'rendering' || c.status === 'queued') ? ` ${c.progress}%` : ''}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setEditingClipId(c.id);
                                setTitle(c.title);
                                setStartTime(c.startTime);
                                setEndTime(c.endTime);
                                setAspectRatio(c.aspectRatio);
                                setOutputFormat(c.outputFormat);
                                setQuality(c.quality);
                                setSpeed(c.speed);
                                setFadeIn(c.fadeIn);
                                setFadeOut(c.fadeOut);
                                setMuteAudio(c.muteAudio);
                                setNotes(c.notes || '');
                              }}
                            >
                              Load
                            </button>
                            {c.status === 'done' && (
                              <a className="btn btn-secondary btn-sm" href={c.downloadUrl}>
                                <Download size={13} />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <aside className="panel">
          <div className="panel-head">
            <h2>{editingClipId ? 'Edit clip' : 'Clip settings'}</h2>
          </div>
          <div className="panel-body stack">
            <div className="field">
              <label htmlFor="clip-title">Title</label>
              <input
                id="clip-title"
                className="input"
                value={title}
                placeholder="Highlight clip"
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="clip-start">Start (sec)</label>
                <input
                  id="clip-start"
                  className="input"
                  type="number"
                  step="0.1"
                  min={0}
                  max={Math.max(0, endTime - 0.1)}
                  value={startTime}
                  onChange={(e) => setStartTime(Math.max(0, Math.min(Number(e.target.value) || 0, Math.max(0, endTime - 0.1))))}
                />
              </div>
              <div className="field">
                <label htmlFor="clip-end">End (sec)</label>
                <input
                  id="clip-end"
                  className="input"
                  type="number"
                  step="0.1"
                  min={startTime + 0.1}
                  max={duration || 36000}
                  value={endTime}
                  onChange={(e) => setEndTime(Math.max(startTime + 0.1, Math.min(duration || 36000, Number(e.target.value) || startTime + 0.1)))}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="clip-aspect">Aspect ratio</label>
                <select id="clip-aspect" className="select" value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)}>
                  <option value="original">Original</option>
                  <option value="9:16">9:16 Vertical</option>
                  <option value="1:1">1:1 Square</option>
                  <option value="4:5">4:5 Portrait</option>
                  <option value="16:9">16:9 Landscape</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="clip-format">Format</label>
                <select id="clip-format" className="select" value={outputFormat} onChange={(e) => setOutputFormat(e.target.value)}>
                  <option value="mp4">MP4</option>
                  <option value="webm">WebM</option>
                  <option value="gif">GIF</option>
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="clip-quality">Quality</label>
                <select id="clip-quality" className="select" value={quality} onChange={(e) => setQuality(e.target.value)}>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="draft">Fast draft</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="clip-speed">Speed</label>
                <select id="clip-speed" className="select" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                  <option value={0.5}>0.5x</option>
                  <option value={0.75}>0.75x</option>
                  <option value={1}>1x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2x</option>
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="clip-fade-in">Fade in (s)</label>
                <input
                  id="clip-fade-in"
                  className="input"
                  type="number"
                  min={0}
                  max={5}
                  step="0.2"
                  value={fadeIn}
                  onChange={(e) => setFadeIn(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                />
              </div>
              <div className="field">
                <label htmlFor="clip-fade-out">Fade out (s)</label>
                <input
                  id="clip-fade-out"
                  className="input"
                  type="number"
                  min={0}
                  max={5}
                  step="0.2"
                  value={fadeOut}
                  onChange={(e) => setFadeOut(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                />
              </div>
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => setMuteAudio((v) => !v)}
            >
              {muteAudio ? <VolumeX size={15} /> : <Volume2 size={15} />}
              <span>{muteAudio ? 'Audio muted' : 'Include audio'}</span>
            </button>

            <div className="field">
              <label htmlFor="clip-notes">Notes</label>
              <textarea
                id="clip-notes"
                className="textarea"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="stack" style={{ gap: 8, paddingTop: 6 }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => saveOrRender(true)}
                style={{ width: '100%', padding: 11 }}
              >
                <Scissors size={15} />
                <span>{busy ? 'Working...' : 'Render clip'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busy}
                onClick={() => saveOrRender(false)}
                style={{ width: '100%' }}
              >
                <Save size={15} />
                <span>Save draft</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
