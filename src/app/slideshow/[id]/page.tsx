'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Slideshow } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Loader2,
  RefreshCw,
  Send,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  X,
  Plus,
  Film,
} from 'lucide-react';

export default function SlideshowPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [slideshow, setSlideshow] = useState<Slideshow | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);
  const [caption, setCaption] = useState('');
  const [hashtagInput, setHashtagInput] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [publishResult, setPublishResult] = useState<string | null>(null);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  const fetchSlideshow = useCallback(async () => {
    try {
      const res = await fetch(`/api/slideshows/${id}`);
      if (!res.ok) {
        router.push('/');
        return;
      }
      const data = await res.json();
      setSlideshow(data);
      setCaption(data.caption);
      setHashtags(data.hashtags || []);
    } catch {
      router.push('/');
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    fetchSlideshow();
  }, [fetchSlideshow]);

  // Poll if still generating
  useEffect(() => {
    if (!slideshow || slideshow.status !== 'generating') return;
    const interval = setInterval(fetchSlideshow, 3000);
    return () => clearInterval(interval);
  }, [slideshow, fetchSlideshow]);

  async function handleSave() {
    if (!slideshow) return;
    setSaving(true);
    try {
      await fetch(`/api/slideshows/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caption,
          hashtags,
          items: slideshow.items,
        }),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleRegenerate() {
    if (!slideshow) return;
    setRegenerating(true);
    try {
      const res = await fetch(`/api/slideshows/${id}/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slideIndex: activeSlide }),
      });
      if (res.ok) {
        const data = await res.json();
        setSlideshow(data);
      }
    } finally {
      setRegenerating(false);
    }
  }

  async function handlePublish() {
    setPublishing(true);
    setPublishResult(null);
    try {
      const res = await fetch(`/api/slideshows/${id}/publish`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setSlideshow(data.slideshow);
        setPublishResult('Draft created in Dropspace!');
      } else {
        setPublishResult(`Error: ${data.error}`);
      }
    } catch (err) {
      setPublishResult(`Error: ${err instanceof Error ? err.message : 'Failed'}`);
    } finally {
      setPublishing(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await fetch(`/api/slideshows/${id}`, { method: 'DELETE' });
      router.push('/');
    } finally {
      setDeleting(false);
    }
  }

  function moveSlide(from: number, to: number) {
    if (!slideshow) return;
    if (to < 0 || to >= slideshow.items.length) return;
    const items = [...slideshow.items];
    const [moved] = items.splice(from, 1);
    items.splice(to, 0, moved);
    setSlideshow({ ...slideshow, items });
    setActiveSlide(to);
  }

  function addHashtag() {
    const tag = hashtagInput.trim().replace(/^#/, '');
    if (tag && !hashtags.includes(tag)) {
      setHashtags([...hashtags, tag]);
    }
    setHashtagInput('');
  }

  function removeHashtag(index: number) {
    setHashtags(hashtags.filter((_, i) => i !== index));
  }

  // Swipe handling for mobile
  function handleTouchStart(e: React.TouchEvent) {
    setTouchStart(e.touches[0].clientX);
  }
  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStart === null || !slideshow) return;
    const diff = touchStart - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0 && activeSlide < slideshow.items.length - 1) {
        setActiveSlide(activeSlide + 1);
      } else if (diff < 0 && activeSlide > 0) {
        setActiveSlide(activeSlide - 1);
      }
    }
    setTouchStart(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-[#ad80ff]" />
      </div>
    );
  }

  if (!slideshow) return null;

  const currentItem = slideshow.items[activeSlide];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      {/* Back + title */}
      <div className="mb-6 flex items-center gap-3">
        <a
          href="/"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2a2a3e] bg-[#1a1a2e] transition-colors hover:bg-[#2a2a3e]"
        >
          <ChevronLeft className="h-4 w-4" />
        </a>
        <div className="flex-1">
          <h1 className="text-lg font-bold">{slideshow.theme}</h1>
          <p className="text-xs text-[#888]">
            {slideshow.items.length} slides
            {slideshow.status === 'generating' && ' (still generating...)'}
          </p>
        </div>
        <Badge
          variant="outline"
          className={
            slideshow.status === 'generating'
              ? 'border-yellow-500/30 bg-yellow-500/20 text-yellow-400'
              : slideshow.status === 'published'
              ? 'border-[#ad80ff]/30 bg-[#ad80ff]/20 text-[#ad80ff]'
              : 'border-emerald-500/30 bg-emerald-500/20 text-emerald-400'
          }
        >
          {slideshow.status}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Left: Editor controls */}
        <div className="order-2 space-y-6 lg:order-1">
          {/* Caption */}
          <div>
            <label className="mb-1.5 block text-sm font-medium">Caption</label>
            <Textarea
              value={caption}
              onChange={e => setCaption(e.target.value)}
              rows={5}
              className="border-[#2a2a3e] bg-[#1a1a2e] text-[#f0f0f0] placeholder:text-[#555]"
            />
          </div>

          {/* Hashtags */}
          <div>
            <label className="mb-1.5 block text-sm font-medium">Hashtags</label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {hashtags.map((tag, i) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="cursor-pointer border-[#2a2a3e] bg-[#1a1a2e] text-[#ad80ff] hover:bg-[#2a2a3e]"
                  onClick={() => removeHashtag(i)}
                >
                  #{tag}
                  <X className="ml-1 h-3 w-3" />
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add hashtag"
                value={hashtagInput}
                onChange={e => setHashtagInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addHashtag();
                  }
                }}
                className="border-[#2a2a3e] bg-[#1a1a2e] text-[#f0f0f0] placeholder:text-[#555]"
              />
              <Button
                variant="outline"
                onClick={addHashtag}
                className="border-[#2a2a3e] bg-[#1a1a2e] hover:bg-[#2a2a3e]"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Save */}
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-[#ad80ff] text-[#0f0f0f] hover:bg-[#c4a0ff]"
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Save Changes
          </Button>

          <Separator className="bg-[#2a2a3e]" />

          {/* Slide reorder controls */}
          {currentItem && (
            <div className="rounded-lg border border-[#2a2a3e] bg-[#1a1a2e] p-4">
              <p className="mb-3 text-sm font-medium">
                Slide {activeSlide + 1}: {currentItem.name}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => moveSlide(activeSlide, activeSlide - 1)}
                  disabled={activeSlide === 0}
                  className="border-[#2a2a3e] bg-[#0f0f0f] hover:bg-[#2a2a3e]"
                >
                  <ChevronUp className="mr-1 h-3 w-3" />
                  Move up
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => moveSlide(activeSlide, activeSlide + 1)}
                  disabled={activeSlide === slideshow.items.length - 1}
                  className="border-[#2a2a3e] bg-[#0f0f0f] hover:bg-[#2a2a3e]"
                >
                  <ChevronDown className="mr-1 h-3 w-3" />
                  Move down
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  className="border-[#2a2a3e] bg-[#0f0f0f] hover:bg-[#2a2a3e]"
                >
                  {regenerating ? (
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-1 h-3 w-3" />
                  )}
                  Regenerate
                </Button>
              </div>
            </div>
          )}

          <Separator className="bg-[#2a2a3e]" />

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={handlePublish}
              disabled={publishing || slideshow.status === 'generating'}
              className="flex-1 bg-[#809fff] text-[#0f0f0f] hover:bg-[#a0b8ff]"
            >
              {publishing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Publish to TikTok
            </Button>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(true)}
              className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </div>

          {publishResult && (
            <div
              className={`rounded-lg p-3 text-sm ${
                publishResult.startsWith('Error')
                  ? 'bg-red-500/10 text-red-400'
                  : 'bg-emerald-500/10 text-emerald-400'
              }`}
            >
              {publishResult}
            </div>
          )}
        </div>

        {/* Right: Phone preview */}
        <div className="order-1 lg:order-2">
          <div className="sticky top-20">
            {/* Phone frame */}
            <div className="mx-auto w-full max-w-[280px]">
              <div className="overflow-hidden rounded-[2rem] border-2 border-[#2a2a3e] bg-[#1a1a2e]">
                {/* Status bar */}
                <div className="flex items-center justify-between bg-black/50 px-5 py-2 text-[10px] text-white/60">
                  <span>9:41</span>
                  <div className="flex gap-1">
                    <span>5G</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Slide area */}
                <div
                  className="relative aspect-[9/16] w-full overflow-hidden bg-black"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                >
                  {currentItem?.imageUrl ? (
                    <img
                      src={currentItem.imageUrl}
                      alt={currentItem.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      {slideshow.status === 'generating' ? (
                        <Loader2 className="h-8 w-8 animate-spin text-[#ad80ff]" />
                      ) : (
                        <Film className="h-8 w-8 text-[#555]" />
                      )}
                    </div>
                  )}

                  {/* Overlay text */}
                  {currentItem && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pt-16">
                      <p className="text-lg font-bold text-white drop-shadow-lg">
                        {currentItem.name}
                      </p>
                      <p className="text-sm font-semibold text-[#ad80ff] drop-shadow-lg">
                        {currentItem.overlay}
                      </p>
                    </div>
                  )}

                  {/* Slide indicator dots */}
                  {slideshow.items.length > 0 && (
                    <div className="absolute inset-x-0 top-3 flex justify-center gap-1">
                      {slideshow.items.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setActiveSlide(i)}
                          className={`h-1 rounded-full transition-all ${
                            i === activeSlide
                              ? 'w-4 bg-[#ad80ff]'
                              : 'w-1 bg-white/40'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Nav arrows */}
                  {activeSlide > 0 && (
                    <button
                      onClick={() => setActiveSlide(activeSlide - 1)}
                      className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                  )}
                  {activeSlide < slideshow.items.length - 1 && (
                    <button
                      onClick={() => setActiveSlide(activeSlide + 1)}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Bottom bar */}
                <div className="flex items-center justify-around bg-black/50 py-3 text-[10px] text-white/60">
                  <span>Home</span>
                  <span>Discover</span>
                  <div className="flex h-6 w-8 items-center justify-center rounded bg-[#ad80ff] text-[10px] font-bold text-black">
                    +
                  </div>
                  <span>Inbox</span>
                  <span>Profile</span>
                </div>
              </div>

              {/* Slide thumbnails below phone */}
              <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
                {slideshow.items.map((item, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveSlide(i)}
                    className={`relative h-14 w-10 flex-shrink-0 overflow-hidden rounded-md border-2 transition-all ${
                      i === activeSlide
                        ? 'border-[#ad80ff]'
                        : 'border-[#2a2a3e] opacity-60 hover:opacity-80'
                    }`}
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#1a1a2e] text-[8px] text-[#555]">
                        {i + 1}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="border-[#2a2a3e] bg-[#1a1a2e] text-[#f0f0f0]">
          <DialogHeader>
            <DialogTitle>Delete slideshow?</DialogTitle>
            <DialogDescription className="text-[#888]">
              This will permanently delete this slideshow and all its images.
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 sm:justify-end">
            <DialogClose
              render={
                <Button
                  variant="outline"
                  className="border-[#2a2a3e] hover:bg-[#2a2a3e]"
                />
              }
            >
              Cancel
            </DialogClose>
            <Button
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              {deleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
