import { NextRequest, NextResponse } from 'next/server';
import { getSlideshow, saveSlideshow, deleteSlideshow } from '@/lib/storage';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const slideshow = getSlideshow(id);
    if (!slideshow) {
      return NextResponse.json({ error: 'Slideshow not found' }, { status: 404 });
    }
    return NextResponse.json(slideshow);
  } catch (err) {
    console.error('Error getting slideshow:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const slideshow = getSlideshow(id);
    if (!slideshow) {
      return NextResponse.json({ error: 'Slideshow not found' }, { status: 404 });
    }

    const body = await request.json();

    if (body.caption !== undefined) slideshow.caption = body.caption;
    if (body.hashtags !== undefined) slideshow.hashtags = body.hashtags;
    if (body.items !== undefined) slideshow.items = body.items;
    if (body.theme !== undefined) slideshow.theme = body.theme;

    slideshow.updatedAt = new Date().toISOString();
    saveSlideshow(slideshow);

    return NextResponse.json(slideshow);
  } catch (err) {
    console.error('Error updating slideshow:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const deleted = deleteSlideshow(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Slideshow not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error deleting slideshow:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
