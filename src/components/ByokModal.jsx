import React, { useEffect, useState } from 'react'
import { I } from '../icons.jsx'
import { PROVIDER_LIST, getProvider, defaultModelFor, DEFAULT_PROVIDER } from '../review.js'

// Bring-your-own-key modal. The key is held in App memory by default and sent
// to exactly one place: the selected provider's own API. Optional "remember in
// this browser" writes it to localStorage in plaintext — clearly warned.
export function ByokModal({ open, provider, apiKey, model, remember, onSave, onClear, onClose }) {
  const [draftProvider, setDraftProvider] = useState(provider || DEFAULT_PROVIDER)
  const [draftKey, setDraftKey] = useState(apiKey || '')
  const [draftModel, setDraftModel] = useState(model || defaultModelFor(provider || DEFAULT_PROVIDER))
  const [draftRemember, setDraftRemember] = useState(Boolean(remember))
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (open) {
      setDraftProvider(provider || DEFAULT_PROVIDER)
      setDraftKey(apiKey || '')
      setDraftModel(model || defaultModelFor(provider || DEFAULT_PROVIDER))
      setDraftRemember(Boolean(remember))
      setShow(false)
    }
  }, [open, provider, apiKey, model, remember])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const p = getProvider(draftProvider)
  const trimmed = draftKey.trim()
  const looksValid = trimmed.startsWith(p.keyPrefix)
  const anyVision = p.models.some((m) => m.vision)

  // Switching provider resets the model to that provider's default. We keep the
  // typed key — the user may be pasting the right one for the new provider.
  const switchProvider = (id) => {
    setDraftProvider(id)
    setDraftModel(defaultModelFor(id))
  }

  const save = () => {
    if (!trimmed) return
    onSave({ provider: draftProvider, apiKey: trimmed, model: draftModel, remember: draftRemember })
  }

  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="AI review settings">
        <div className="modal-head">
          <div className="ch-titles">
            <span className="eyebrow">AI review · bring your own key</span>
            <span className="h-card">Connect a model</span>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <I.X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <p className="byok-note">
            The deck stays in your browser. On Review, the slides — and, where the model supports it,
            slide images — are sent to exactly one place: <span className="mono">{p.endpoint}</span>.
            The key is never sent anywhere else and there is no backend.
          </p>

          <div className="field">
            <label className="field-label" htmlFor="byok-provider">Provider</label>
            <select
              id="byok-provider"
              className="login-input"
              value={draftProvider}
              onChange={(e) => switchProvider(e.target.value)}
            >
              {PROVIDER_LIST.map((pr) => (
                <option key={pr.id} value={pr.id}>{pr.label}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="byok-key">{p.label} API key</label>
            <div className="key-row">
              <input
                id="byok-key"
                className="login-input mono"
                type={show ? 'text' : 'password'}
                placeholder={p.placeholder}
                value={draftKey}
                spellCheck={false}
                autoComplete="off"
                onChange={(e) => setDraftKey(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && save()}
              />
              <button
                className="btn btn-outline btn-icon"
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Hide key' : 'Show key'}
              >
                {show ? <I.EyeOff size={16} /> : <I.Eye size={16} />}
              </button>
            </div>
            {trimmed && !looksValid && (
              <span className="field-hint warn">{p.keyHint}</span>
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="byok-model">Model</label>
            <select
              id="byok-model"
              className="login-input"
              value={draftModel}
              onChange={(e) => setDraftModel(e.target.value)}
            >
              {p.models.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
            <span className="field-hint">
              {anyVision
                ? 'Vision-capable models read your slide images for sharper, design-aware feedback.'
                : 'This provider reads the extracted slide text only — not slide images.'}
            </span>
          </div>

          <label className="remember-row">
            <input
              type="checkbox"
              checked={draftRemember}
              onChange={(e) => setDraftRemember(e.target.checked)}
            />
            <span>
              Remember this key in this browser.
              <span className="field-hint warn"> Stored as plaintext in localStorage — only on a device you trust.</span>
            </span>
          </label>
        </div>

        <div className="modal-foot">
          <span className="byok-status-line">
            <span className={`dot ${apiKey ? 'dot-green' : 'dot-grey'}`} />
            {apiKey ? 'Key connected' : 'No key stored'}
          </span>
          <div className="byok-actions">
            {apiKey && (
              <button className="btn btn-ghost btn-danger" onClick={onClear}>Forget key</button>
            )}
            <button className="btn btn-blue" disabled={!trimmed} onClick={save}>
              <I.Key size={15} /> Save key
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
