import { sanitizeImageUrl } from '../utils/format';

/**
 * فایل مرکزی مدیریت تصاویر کافه دورهمی
 * برای جایگزینی تصاویر با عکس‌های اختصاصی کافه، کافیست مسیرهای زیر را ویرایش کنید.
 */
export const CAFE_IMAGES = {
  hero: '/src/assets/images/hero_dorehami_table_1798450177163.jpg',
  about: '/src/assets/images/about_cafe_interior_1798450179576.jpg',
  hot_coffee: '/src/assets/images/cat_hot_coffee_1798450177281.jpg',
  cold_coffee: '/src/assets/images/cat_cold_coffee_1798450178174.jpg',
  hot_drinks: '/src/assets/images/cat_hot_coffee_1798450177281.jpg',
  cold_drinks: '/src/assets/images/cat_cold_coffee_1798450178174.jpg',
  breakfast: '/src/assets/images/cat_breakfast_1798450177713.jpg',
  desserts: '/src/assets/images/cat_desserts_1798450179056.jpg',
} as const;

export type ImageKey = keyof typeof CAFE_IMAGES;

export function resolveCafeImage(
  imageRef: string | undefined | null,
  fallbackKey: ImageKey = 'hot_coffee'
): string {
  if (imageRef && imageRef in CAFE_IMAGES) {
    return CAFE_IMAGES[imageRef as ImageKey];
  }
  const safe = sanitizeImageUrl(imageRef);
  if (safe) return safe;
  return CAFE_IMAGES[fallbackKey];
}
