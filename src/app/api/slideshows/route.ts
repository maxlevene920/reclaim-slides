import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { Slideshow, SlideshowItem } from '@/lib/types';
import { saveSlideshow, listSlideshows, saveSlideImage } from '@/lib/storage';
import { generateItemList, generateProductImage, generateCaption } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { theme, numSlides = 8 } = body;

    if (!theme) {
      return NextResponse.json({ error: 'Theme is required' }, { status: 400 });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    // Create initial slideshow in generating state
    const slideshow: Slideshow = {
      id,
      theme,
      status: 'generating',
      items: [],
      caption: '',
      hashtags: [],
      createdAt: now,
      updatedAt: now,
    };
    saveSlideshow(slideshow);

    // Generate items list
    let itemsData: Array<{ name: string; price: number; overlay: string }>;
    try {
      itemsData = await generateItemList(theme, numSlides);
    } catch (err) {
      slideshow.status = 'ready';
      slideshow.updatedAt = new Date().toISOString();
      saveSlideshow(slideshow);
      return NextResponse.json(
        { error: `Failed to generate items: ${err instanceof Error ? err.message : 'Unknown error'}` },
        { status: 500 }
      );
    }

    // Generate images one at a time with delays
    const items: SlideshowItem[] = [];
    for (let i = 0; i < itemsData.length; i++) {
      const item = itemsData[i];
      let imageUrl = '';

      try {
        const imageBuffer = await generateProductImage(item.name);
        imageUrl = saveSlideImage(id, i, imageBuffer);
      } catch (err) {
        console.error(`Failed to generate image for ${item.name}:`, err);
        imageUrl = ''; // Will show placeholder in UI
      }

      items.push({
        name: item.name,
        price: item.price,
        imageUrl,
        overlay: item.overlay,
      });

      // Update slideshow progress
      slideshow.items = [...items];
      slideshow.updatedAt = new Date().toISOString();
      saveSlideshow(slideshow);

      // 2-second delay between image generations (skip after last)
      if (i < itemsData.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    // Generate caption
    try {
      const { caption, hashtags } = await generateCaption(theme, items);
      slideshow.caption = caption;
      slideshow.hashtags = hashtags;
    } catch (err) {
      console.error('Failed to generate caption:', err);
      slideshow.caption = `Check out these ${theme} finds! Save this and search "Reclaim" on the App Store. Follow for Part 2!`;
      slideshow.hashtags = ['reselling', 'thrifting', 'reclaim', theme.replace(/\s+/g, '').toLowerCase()];
    }

    slideshow.status = 'ready';
    slideshow.updatedAt = new Date().toISOString();
    saveSlideshow(slideshow);

    return NextResponse.json(slideshow);
  } catch (err) {
    console.error('Error creating slideshow:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const slideshows = listSlideshows();
    return NextResponse.json(slideshows);
  } catch (err) {
    console.error('Error listing slideshows:', err);
    return NextResponse.json(
      { error: 'Failed to list slideshows' },
      { status: 500 }
    );
  }
}
