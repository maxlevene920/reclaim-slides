import { NextRequest, NextResponse } from 'next/server';
import { getSlideshow, saveSlideshow, readSlideImageAsBase64 } from '@/lib/storage';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const slideshow = getSlideshow(id);
    if (!slideshow) {
      return NextResponse.json({ error: 'Slideshow not found' }, { status: 404 });
    }

    const dropspaceKey = process.env.DROPSPACE_API_KEY;
    if (!dropspaceKey) {
      return NextResponse.json({ error: 'DROPSPACE_API_KEY is not configured' }, { status: 500 });
    }

    // Build media array with base64 images
    const media: Array<{ type: string; data: string; mimeType: string }> = [];
    for (let i = 0; i < slideshow.items.length; i++) {
      const base64 = readSlideImageAsBase64(slideshow.id, i);
      if (base64) {
        media.push({
          type: 'image',
          data: base64,
          mimeType: 'image/png',
        });
      }
    }

    if (media.length === 0) {
      return NextResponse.json({ error: 'No images available to publish' }, { status: 400 });
    }

    // Build full caption with hashtags
    const hashtagStr = slideshow.hashtags.map(h => (h.startsWith('#') ? h : `#${h}`)).join(' ');
    const fullCaption = `${slideshow.caption}\n\n${hashtagStr}`;

    // Create Dropspace launch as draft
    const response = await fetch('https://www.dropspace.dev/api/v1/launches', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${dropspaceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        media,
        caption: fullCaption,
        platforms: ['tiktok'],
        settings: {
          tiktok: {
            privacy_level: 'SELF_ONLY',
            disable_duet: false,
            disable_stitch: false,
            disable_comment: false,
          },
        },
        draft: true,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      return NextResponse.json(
        { error: `Dropspace API error: ${response.status} ${err}` },
        { status: 500 }
      );
    }

    const launchData = await response.json();
    slideshow.dropspaceLaunchId = launchData.id || launchData.launchId;
    slideshow.status = 'published';
    slideshow.updatedAt = new Date().toISOString();
    saveSlideshow(slideshow);

    return NextResponse.json({
      slideshow,
      launch: launchData,
    });
  } catch (err) {
    console.error('Error publishing slideshow:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
