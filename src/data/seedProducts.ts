import { Product } from '../types';

// These starter records make the UI usable before Supabase is configured.
// Replace the descriptions, prices, and image choices with your own researched data.
export const SEED_PRODUCTS: Product[] = [
  {
    id: 'demo-nuwara-eliya', slug: 'nuwara-eliya-highland', name: 'Nuwara Eliya Highland',
    category: 'Black tea', origin: 'Nuwara Eliya',
    description: 'A bright, gently brisk high-grown black tea with a clean finish. Packed in a small batch to keep its delicate floral character.',
    priceLkr: 1450, imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&q=85',
    stock: 24, featured: true, brewGuide: 'Use 1 teaspoon per 200 ml of freshly boiled water. Steep for 3–4 minutes, then enjoy plain or with a splash of milk.',
  },
  {
    id: 'demo-kandy-chai', slug: 'kandy-spiced-chai', name: 'Kandy Spiced Chai',
    category: 'Spiced tea', origin: 'Kandy',
    description: 'A warming Ceylon black tea blend with cinnamon, cardamom, and a little ginger. Comforting, aromatic, and made for slow afternoons.',
    priceLkr: 1680, imageUrl: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=900&q=85',
    stock: 18, featured: true, brewGuide: 'Simmer 1 teaspoon with 200 ml of water for 4 minutes. Add milk and sweetener to taste.',
  },
  {
    id: 'demo-ella-green', slug: 'ella-gentle-green', name: 'Ella Gentle Green',
    category: 'Green tea', origin: 'Uva',
    description: 'Lightly processed green tea with a soft grassy aroma and a mellow finish. A gentle cup for a calm start to the day.',
    priceLkr: 1550, imageUrl: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85',
    stock: 21, featured: true, brewGuide: 'Cool boiled water for about 2 minutes. Steep 1 teaspoon for 2 minutes to keep the cup smooth and fresh.',
  },
  {
    id: 'demo-ruhuna-cinnamon', slug: 'ruhuna-cinnamon-black', name: 'Ruhuna Cinnamon Black',
    category: 'Flavoured tea', origin: 'Ruhuna',
    description: 'Full-bodied low-grown black tea paired with fragrant Sri Lankan cinnamon. A naturally sweet aroma with a rounded finish.',
    priceLkr: 1720, imageUrl: 'https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?auto=format&fit=crop&w=900&q=85',
    stock: 16, featured: false, brewGuide: 'Steep 1 teaspoon in freshly boiled water for 3–4 minutes. Delicious without milk.',
  },
  {
    id: 'demo-herbal-evening', slug: 'evening-herbal-blend', name: 'Evening Herbal Blend',
    category: 'Herbal', origin: 'Central Province',
    description: 'A caffeine-free herbal infusion with lemongrass and a soft citrus note. An easy evening drink for a quiet moment.',
    priceLkr: 1320, imageUrl: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=900&q=85',
    stock: 30, featured: false, brewGuide: 'Add 1 teaspoon to 200 ml of hot water and steep for 5 minutes. Add honey if you prefer a sweeter cup.',
  },
  {
    id: 'demo-udapussellawa', slug: 'udapussellawa-orange-pekoe', name: 'Udapussellawa Orange Pekoe',
    category: 'Black tea', origin: 'Udapussellawa',
    description: 'A lively, medium-bodied tea with a coppery colour and a fresh, brisk finish. A versatile everyday Ceylon cup.',
    priceLkr: 1380, imageUrl: 'https://images.unsplash.com/photo-1563911892437-1feda0179e1b?auto=format&fit=crop&w=900&q=85',
    stock: 27, featured: false, brewGuide: 'Steep 1 teaspoon in 200 ml of freshly boiled water for 3 minutes. Adjust the time to taste.',
  },
];
