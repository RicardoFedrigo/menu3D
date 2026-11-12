import { useEffect, useState } from 'react';
import { dishes } from '../data/menu';
import type { DishId } from '../three/models';

export type Thumbnails = Partial<Record<DishId, string>>;

export function useThumbnails(): Thumbnails {
  const [thumbnails, setThumbnails] = useState<Thumbnails>({});

  useEffect(() => {
    let cancelled = false;

    const generate = async () => {
      try {
        const { createThumbnailStudio } = await import('../three/thumbnails');
        if (cancelled) return;
        const studio = createThumbnailStudio();
        try {
          for (const dish of dishes) {
            if (cancelled) return;
            const url = studio.render(dish);
            setThumbnails((current) => ({ ...current, [dish.id]: url }));
            await new Promise((resolve) => window.setTimeout(resolve, 24));
          }
        } finally {
          studio.dispose();
        }
      } catch (error) {
        console.warn('Não foi possível gerar as miniaturas 3D.', error);
      }
    };

    void generate();
    return () => {
      cancelled = true;
    };
  }, []);

  return thumbnails;
}
