import { useState, useRef } from 'react';
import { ImagePlus, Link2, Send, X, Loader2 } from 'lucide-react';
import Avatar from './Avatar';
import { processImageFile } from '../utils/image';

const MAX_TEXT = 2000;

export default function CreatePostCard({ user, textareaRef, onCreatePost, onRequireAuth }) {
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [processingImg, setProcessingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setProcessingImg(true);
    try {
      const processed = await processImageFile(file);
      setImage(processed);
      setShowUrlInput(false);
      setUrlDraft('');
    } catch (err) {
      setError(err.message || 'Could not load image.');
    } finally {
      setProcessingImg(false);
    }
  }

  function handleApplyUrl() {
    setError('');
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      setImage('');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setError('Image URL must start with http:// or https://');
        return;
      }
      setImage(trimmed);
      setShowUrlInput(false);
    } catch (_err) {
      setError('Please enter a valid image URL.');
    }
  }

  function clearImage() {
    setImage('');
    setUrlDraft('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) {
      onRequireAuth('login');
      return;
    }

    setError('');
    const trimmedText = text.trim();
    const finalImage = image.trim() || urlDraft.trim();

    if (!trimmedText && !finalImage) {
      setError('Add some text or an image — either one is enough to post!');
      return;
    }

    setSubmitting(true);
    try {
      await onCreatePost({ text: trimmedText, image: finalImage });
      setText('');
      setImage('');
      setUrlDraft('');
      setShowUrlInput(false);
    } catch (err) {
      setError(err.message || 'Could not publish post.');
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit = Boolean(text.trim() || image.trim() || urlDraft.trim()) && !submitting && !processingImg;

  return (
    <section className="card composer-card" id="create-post-composer" aria-label="Create a post">
      <form onSubmit={handleSubmit}>
        <div className="composer-top">
          <Avatar
            name={user ? user.username : 'You'}
            color={user ? user.avatarColor : '#64748B'}
            size={42}
          />
          <div className="composer-input-wrap">
            <textarea
              ref={textareaRef}
              className="composer-textarea"
              placeholder={
                user
                  ? `What's on your mind, ${user.username}? Share an update or photo...`
                  : 'Sign in to share a text update or image with the community...'
              }
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError('');
              }}
              onFocus={() => {
                if (!user) {
                  textareaRef?.current?.blur();
                  onRequireAuth('signup');
                }
              }}
              maxLength={MAX_TEXT}
              rows={2}
            />

            {showUrlInput && (
              <div className="composer-url-row">
                <input
                  type="url"
                  className="composer-url-input"
                  placeholder="Paste an image URL (https://...)"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={handleApplyUrl}
                >
                  Preview
                </button>
              </div>
            )}

            {image && (
              <div className="composer-preview">
                <img
                  src={image}
                  alt="Post attachment preview"
                  onError={() => {
                    setError('Could not load that image URL. Please try another.');
                    setImage('');
                  }}
                />
                <button
                  type="button"
                  className="composer-preview-remove"
                  onClick={clearImage}
                  aria-label="Remove image"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {error && <div className="composer-error">{error}</div>}
          </div>
        </div>

        <div className="composer-footer">
          <div className="composer-tools">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={handleFileSelect}
            />
            <button
              type="button"
              className="composer-tool-btn"
              onClick={() => {
                if (!user) {
                  onRequireAuth('login');
                  return;
                }
                fileInputRef.current?.click();
              }}
              disabled={processingImg}
            >
              {processingImg ? <Loader2 size={16} className="spin" /> : <ImagePlus size={16} />}
              {processingImg ? 'Loading...' : 'Photo'}
            </button>

            <button
              type="button"
              className={`composer-tool-btn ${showUrlInput ? 'active' : ''}`}
              onClick={() => {
                if (!user) {
                  onRequireAuth('login');
                  return;
                }
                setShowUrlInput((prev) => !prev);
              }}
            >
              <Link2 size={16} />
              Image URL
            </button>
          </div>

          <div className="composer-submit-group">
            {text.length > 0 && (
              <span className={`char-count ${text.length > MAX_TEXT - 150 ? 'warn' : ''}`}>
                {text.length}/{MAX_TEXT}
              </span>
            )}
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={user ? !canSubmit : false}
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="spin" />
                  Posting...
                </>
              ) : (
                <>
                  <Send size={15} />
                  Post
                </>
              )}
            </button>
          </div>
        </div>
        <p className="composer-hint">Post text, an image, or both — neither field is mandatory.</p>
      </form>
    </section>
  );
}
