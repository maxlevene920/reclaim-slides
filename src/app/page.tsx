'use client';

import { useEffect, useState } from 'react';
import { Slideshow } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Film, Loader2 } from 'lucide-react';

export default function Dashboard() {
  const [slideshows, setSlideshows] = useState<Slideshow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/slideshows')
      .then(res => res.json())
      .then(data => {
        setSlideshows(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const statusColor: Record<string, string> = {
    generating: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    ready: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    published: 'bg-[#ad80ff]/20 text-[#ad80ff] border-[#ad80ff]/30',
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Slideshows</h1>
          <p className="mt-1 text-sm text-[#888]">
            Create TikTok slideshows with AI-generated product photos
          </p>
        </div>
        <a
          href="/create"
          className="flex items-center gap-2 rounded-lg bg-[#ad80ff] px-5 py-2.5 text-sm font-medium text-[#0f0f0f] transition-colors hover:bg-[#c4a0ff] active:scale-95"
        >
          <Plus className="h-4 w-4" />
          New Slideshow
        </a>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#ad80ff]" />
        </div>
      ) : slideshows.length === 0 ? (
        <a
          href="/create"
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#2a2a3e] py-20 text-center transition-colors hover:border-[#ad80ff]/50"
        >
          <Film className="mb-3 h-12 w-12 text-[#888]" />
          <p className="text-lg font-medium">No slideshows yet</p>
          <p className="mt-1 text-sm text-[#888]">
            Tap to create your first TikTok slideshow
          </p>
        </a>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {slideshows.map(s => (
            <a key={s.id} href={`/slideshow/${s.id}`}>
              <Card className="group cursor-pointer overflow-hidden border-[#2a2a3e] bg-[#1a1a2e] transition-all hover:border-[#ad80ff]/50 hover:shadow-lg hover:shadow-[#ad80ff]/5">
                <div className="relative aspect-[9/16] max-h-[200px] w-full overflow-hidden bg-[#0f0f0f]">
                  {s.items[0]?.imageUrl ? (
                    <img
                      src={s.items[0].imageUrl}
                      alt={s.items[0].name}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Film className="h-8 w-8 text-[#888]" />
                    </div>
                  )}
                  <div className="absolute bottom-2 right-2">
                    <Badge
                      variant="outline"
                      className={`text-xs ${statusColor[s.status] || ''}`}
                    >
                      {s.status}
                    </Badge>
                  </div>
                  {s.items.length > 0 && (
                    <div className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">
                      {s.items.length} slides
                    </div>
                  )}
                </div>
                <CardContent className="p-3">
                  <p className="truncate font-medium">{s.theme}</p>
                  <p className="mt-1 text-xs text-[#888]">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
