import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, X } from 'lucide-react';

export function ChatWidget() {
  const [open, setOpen] = useState(false);

  return (
    <div className="po-chat-root">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 14 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="po-chat-drawer"
            role="dialog"
            aria-label="Quick help"
          >
            <div className="po-chat-head">
              <div>
                <b style={{ display: 'block', color: '#fff', fontSize: 15 }}>Clipy Support</b>
                <small style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Quick links and setup</small>
              </div>
              <button
                type="button"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
                style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="po-chat-body">
              <div className="po-reply-bubble" style={{ fontSize: 13 }}>
                Need help clipping a video or configuring FFmpeg? Jump straight to a section below.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
                <Link className="po-mega-link" to="/how-it-works" onClick={() => setOpen(false)}>
                  <span><b>How clipping works</b><small>4-step pipeline overview</small></span>
                </Link>
                <Link className="po-mega-link" to="/modules/render-queue" onClick={() => setOpen(false)}>
                  <span><b>Background render queue</b><small>FFmpeg workers and SSE progress</small></span>
                </Link>
                <Link className="po-mega-link" to="/app/studio" onClick={() => setOpen(false)}>
                  <span><b>Open Clip Studio</b><small>Upload or generate a sample clip</small></span>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        className="po-chat-fab"
        aria-label={open ? 'Close help' : 'Open help'}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </motion.button>
    </div>
  );
}
