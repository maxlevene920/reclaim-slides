import { NextRequest, NextResponse } from 'next/server';
import { getSlideshow, saveSlideshow, saveSlideImage } from '@/lib/storage';
import { generateProductImage } from '@/lib/gemini';

export async function POST(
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
    const { slideIndex } = body;

    if (slideIndex === undefined || slideIndex < 0 || slideIndex >= slideshow.items.length) {
      return NextResponse.json({ error: 'Invalid slide index' }, { status: 400 });
    }

    const item = slideshow.items[slideIndex];

    try {
      const imageBuffer = await generateProductImage(item.name);
      const imageUrl = saveSlideImage(id, slideIndex, imageBuffer);
      slideshow.items[slideIndex].imageUrl = imageUrl;
      slideshow.updatedAt = new Date().toISOString();
      saveSlideshow(slideshow);
    } catch (err) {
      return NextResponse.json(
        { error: `Failed to regenerate image: ${err instanceof Error ? err.message : 'Unknown error'}` },
        { status: 500 }
      );
    }

    return NextResponse.json(slideshow);
  } catch (err) {
    console.error('Error regenerating slide:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
