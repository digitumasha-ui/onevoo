/**
 * Curated Video & Creator Categories on Onevoo
 * Every category maps to real creator reels, stories, and active brand briefs.
 */

export const VIDEO_CATEGORIES = [
  {
    slug: 'beauty',
    name: 'Beauty & Skincare',
    title: 'Beauty & Skincare Short Videos',
    description:
      'Watch skincare routines, beauty tutorials, and cosmetic brand campaign reels by verified creators.',
    keywords: ['beauty', 'skincare', 'nykaa', 'serum', 'glam', 'makeup', 'cosmetic'],
    accent: '#ec4899',
  },
  {
    slug: 'fashion',
    name: 'Fashion & Streetwear',
    title: 'Fashion & Streetwear Short Videos',
    description:
      'Explore fashion lookbooks, streetwear drops, and editorial short videos from Indian creators on Onevoo.',
    keywords: ['fashion', 'streetwear', 'couture', 'lehenga', 'runway', 'lookbook', 'style', 'bridal'],
    accent: '#7025e1',
  },
  {
    slug: 'technology',
    name: 'Technology & Gadgets',
    title: 'Technology & Gadget Short Videos',
    description:
      'Watch hands-on smartphone reviews, camera gear tests, and tech creator reels on Onevoo.',
    keywords: ['tech', 'technology', 'samsung', 'galaxy', 'camera', 'gadget', 'hardware', 'sony'],
    accent: '#3b82f6',
  },
  {
    slug: 'food',
    name: 'Food & Culinary',
    title: 'Food & Culinary Short Videos',
    description:
      'Explore street food stories, chef recipes, and cafe culture short videos across Indian cities.',
    keywords: ['food', 'culinary', 'chef', 'coffee', 'cafe', 'paranthe', 'swiggy', 'gourmet'],
    accent: '#f59e0b',
  },
  {
    slug: 'travel',
    name: 'Travel & Heritage',
    title: 'Travel & Heritage Short Videos',
    description:
      'Discover cinematic travel reels, cultural heritage stories, and destination shoots across India.',
    keywords: ['travel', 'heritage', 'varanasi', 'ghat', 'goa', 'wanderlust', 'stays', 'airbnb'],
    accent: '#06b6d4',
  },
  {
    slug: 'music-dance',
    name: 'Music & Dance',
    title: 'Music & Dance Short Videos',
    description:
      'Watch folk music productions, classical fusion choreography, and music video reels by Indian creators.',
    keywords: ['music', 'dance', 'beats', 'dhol', 'choreography', 'spotify', 'performer'],
    accent: '#10b981',
  },
  {
    slug: 'lifestyle',
    name: 'Lifestyle & Culture',
    title: 'Lifestyle & Culture Short Videos',
    description:
      'Browse everyday creator stories, art, photography, and regional cultural reels from across India.',
    keywords: ['lifestyle', 'culture', 'art', 'sculpt', 'kolkata', 'mumbai', 'creator'],
    accent: '#dfb640',
  },
];

export function getCategoryBySlug(slug) {
  return VIDEO_CATEGORIES.find((cat) => cat.slug === slug) || null;
}

export function inferVideoCategory(video) {
  if (!video) return 'lifestyle';
  if (video.categorySlug && getCategoryBySlug(video.categorySlug)) {
    return video.categorySlug;
  }
  const haystack = `${video.title || ''} ${video.culturalTheme || ''} ${video.brand || ''} ${video.brand_name || ''} ${video.caption || ''} ${video.description || ''} ${video.niche || ''}`.toLowerCase();
  for (const cat of VIDEO_CATEGORIES) {
    if (cat.keywords.some((kw) => haystack.includes(kw))) {
      return cat.slug;
    }
  }
  return 'lifestyle';
}
