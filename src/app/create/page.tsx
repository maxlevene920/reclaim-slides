'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, Zap } from 'lucide-react';

const PRESETS = [
  { label: 'Doom pile items', emoji: '🗑️' },
  { label: 'Kitchen items worth money', emoji: '🍳' },
  { label: 'Garage finds', emoji: '🔧' },
  { label: 'Closet cleanout', emoji: '👗' },
  { label: 'Kids toys worth money', emoji: '🧸' },
];

type ProgressState =
  | { step: 'idle' }
  | { step: 'generating-items' }
  | { step: 'generating-image'; current: number; total: number }
  | { step: 'generating-caption' }
  | { step: 'done'; id: string }
  | { step: 'error'; message: string };

export default function CreatePage() {
  const router = useRouter();
  const [theme, setTheme] = useState('');
  const [numSlides, setNumSlides] = useState(8);
  const [progress, setProgress] = useState<ProgressState>({ step: 'idle' });
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  async function handleGenerate() {
    if (!theme.trim()) return;

    setProgress({ step: 'generating-items' });

    try {
      // Fire off the creation request (this will take a while)
      const createPromise = fetch('/api/slideshows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: theme.trim(), numSlides }),
      });

      // Meanwhile, poll for progress once we have the ID
      // We get the ID from the list endpoint by checking for generating status
      let slideshowId: string | null = null;

      pollingRef.current = setInterval(async () => {
        try {
          const res = await fetch('/api/slideshows');
          const list = await res.json();
          const generating = list.find(
            (s: { status: string; theme: string }) =>
              s.status === 'generating' && s.theme === theme.trim()
          );
          if (generating) {
            slideshowId = generating.id;
            const itemCount = generating.items?.length || 0;
            if (itemCount > 0) {
              setProgress({
                step: 'generating-image',
                current: itemCount,
                total: numSlides,
              });
            }
          }
        } catch {
          // ignore polling errors
        }
      }, 2000);

      const response = await createPromise;

      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }

      if (!response.ok) {
        const err = await response.json();
        setProgress({ step: 'error', message: err.error || 'Generation failed' });
        return;
      }

      const slideshow = await response.json();
      setProgress({ step: 'done', id: slideshow.id });

      // Auto-navigate after a brief moment
      setTimeout(() => {
        router.push(`/slideshow/${slideshow.id}`);
      }, 500);
    } catch (err) {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      setProgress({
        step: 'error',
        message: err instanceof Error ? err.message : 'Something went wrong',
      });
    }
  }

  const isGenerating = progress.step !== 'idle' && progress.step !== 'error';

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Create Slideshow</h1>
        <p className="mt-1 text-sm text-[#888]">
          Pick a theme and let AI generate product photos for your TikTok
        </p>
      </div>

      {/* Quick Presets */}
      <div className="mb-6">
        <p className="mb-3 text-sm font-medium text-[#888]">Quick start</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map(p => (
            <button
              key={p.label}
              onClick={() => setTheme(p.label)}
              disabled={isGenerating}
              className="flex items-center gap-1.5 rounded-full border border-[#2a2a3e] bg-[#1a1a2e] px-4 py-2 text-sm transition-colors hover:border-[#ad80ff]/50 hover:bg-[#ad80ff]/10 disabled:opacity-50"
            >
              <span>{p.emoji}</span>
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Form */}
      <Card className="border-[#2a2a3e] bg-[#1a1a2e]">
        <CardContent className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Theme</label>
            <Input
              placeholder="e.g. Thrift store finds worth $100+"
              value={theme}
              onChange={e => setTheme(e.target.value)}
              disabled={isGenerating}
              className="border-[#2a2a3e] bg-[#0f0f0f] text-[#f0f0f0] placeholder:text-[#555]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Number of slides
            </label>
            <div className="flex items-center gap-3">
              {[4, 6, 8, 10].map(n => (
                <button
                  key={n}
                  onClick={() => setNumSlides(n)}
                  disabled={isGenerating}
                  className={`flex h-10 w-14 items-center justify-center rounded-lg border text-sm font-medium transition-colors ${
                    numSlides === n
                      ? 'border-[#ad80ff] bg-[#ad80ff]/20 text-[#ad80ff]'
                      : 'border-[#2a2a3e] bg-[#0f0f0f] text-[#888] hover:border-[#ad80ff]/30'
                  } disabled:opacity-50`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={!theme.trim() || isGenerating}
            className="w-full bg-[#ad80ff] py-6 text-base font-semibold text-[#0f0f0f] hover:bg-[#c4a0ff] disabled:opacity-50"
          >
            {isGenerating ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-5 w-5" />
            )}
            {isGenerating ? 'Generating...' : 'Generate Slideshow'}
          </Button>
        </CardContent>
      </Card>

      {/* Progress */}
      {progress.step !== 'idle' && (
        <Card className="mt-6 border-[#2a2a3e] bg-[#1a1a2e]">
          <CardContent className="p-6">
            <div className="space-y-3">
              <ProgressStep
                label="Generating item list"
                status={
                  progress.step === 'generating-items'
                    ? 'active'
                    : progress.step === 'generating-image' ||
                      progress.step === 'generating-caption' ||
                      progress.step === 'done'
                    ? 'done'
                    : 'pending'
                }
              />
              <ProgressStep
                label={
                  progress.step === 'generating-image'
                    ? `Generating slide ${progress.current} of ${progress.total}`
                    : 'Generating product photos'
                }
                status={
                  progress.step === 'generating-image'
                    ? 'active'
                    : progress.step === 'generating-caption' ||
                      progress.step === 'done'
                    ? 'done'
                    : 'pending'
                }
              />
              <ProgressStep
                label="Writing caption and hashtags"
                status={
                  progress.step === 'generating-caption'
                    ? 'active'
                    : progress.step === 'done'
                    ? 'done'
                    : 'pending'
                }
              />
              {progress.step === 'done' && (
                <div className="flex items-center gap-2 pt-2 text-emerald-400">
                  <Zap className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    Slideshow ready! Redirecting...
                  </span>
                </div>
              )}
              {progress.step === 'error' && (
                <div className="pt-2">
                  <Badge variant="destructive" className="text-sm">
                    {progress.message}
                  </Badge>
                  <button
                    onClick={() => setProgress({ step: 'idle' })}
                    className="mt-2 block text-sm text-[#ad80ff] underline"
                  >
                    Try again
                  </button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ProgressStep({
  label,
  status,
}: {
  label: string;
  status: 'pending' | 'active' | 'done';
}) {
  return (
    <div className="flex items-center gap-3">
      {status === 'active' && (
        <Loader2 className="h-4 w-4 animate-spin text-[#ad80ff]" />
      )}
      {status === 'done' && (
        <div className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500">
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="1.5,5.5 4,8 8.5,2" />
          </svg>
        </div>
      )}
      {status === 'pending' && (
        <div className="h-4 w-4 rounded-full border border-[#2a2a3e]" />
      )}
      <span
        className={`text-sm ${
          status === 'active'
            ? 'text-[#f0f0f0]'
            : status === 'done'
            ? 'text-emerald-400'
            : 'text-[#555]'
        }`}
      >
        {label}
      </span>
    </div>
  );
}
