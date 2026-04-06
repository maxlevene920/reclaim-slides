export interface SlideshowItem {
  name: string;
  price: number;
  imageUrl: string;
  overlay: string;
}

export interface Slideshow {
  id: string;
  theme: string;
  status: 'generating' | 'ready' | 'published';
  items: SlideshowItem[];
  caption: string;
  hashtags: string[];
  dropspaceLaunchId?: string;
  createdAt: string;
  updatedAt: string;
}
