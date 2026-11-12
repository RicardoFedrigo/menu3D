import { useEffect, useRef, type CSSProperties } from 'react';
import { formatPrice, type Dish } from '../data/menu';
import { Preview3D } from './Preview3D';
import { CameraIcon, CloseIcon, CubeIcon, RulerIcon } from './Icons';

interface DishSheetProps {
  dish: Dish;
  onClose: () => void;
  onView3D: () => void;
}

export function DishSheet({ dish, onClose, onView3D }: DishSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    sheetRef.current?.focus();
    document.documentElement.classList.add('sheet-open');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.classList.remove('sheet-open');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const style = {
    '--glow': dish.palette.glow,
    '--plate': dish.palette.plate,
  } as CSSProperties;

  return (
    <div
      className="sheet-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <article
        ref={sheetRef}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`dish-title-${dish.id}`}
        style={style}
        tabIndex={-1}
      >
        <button
          type="button"
          className="sheet-close"
          onClick={onClose}
          aria-label="Fechar detalhes do prato"
        >
          <CloseIcon />
        </button>

        <div className="sheet-media">
          <span className="sheet-media-badge">
            <CubeIcon />
            3D ao vivo
          </span>
          <Preview3D dish={dish} />
          <span className="preview-hint">Arraste para girar</span>
        </div>

        <div className="sheet-content">
          <span className="sheet-eyebrow">
            {dish.category}
            {dish.badge ? ` · ${dish.badge}` : ''}
          </span>
          <h2 id={`dish-title-${dish.id}`}>{dish.name}</h2>
          <p className="sheet-tagline">{dish.tagline}</p>
          <span className="sheet-price">{formatPrice(dish.price)}</span>

          <p className="sheet-desc">{dish.description}</p>

          <div className="chips" aria-label="Ingredientes">
            {dish.ingredients.map((ingredient) => (
              <span className="chip" key={ingredient}>
                {ingredient}
              </span>
            ))}
          </div>

          <div className="spec-grid">
            <div className="spec">
              <span>
                <RulerIcon />
                Tamanho real
              </span>
              <strong>{dish.realSize}</strong>
            </div>
            <div className="spec">
              <span>Preparo</span>
              <strong>{dish.prepTime}</strong>
            </div>
            <div className="spec">
              <span>Serve</span>
              <strong>{dish.serves}</strong>
            </div>
          </div>

          <p className="pairing">
            <b>Harmoniza com</b> {dish.pairing}
          </p>

          <div className="sheet-cta">
            <button type="button" className="btn-ar" onClick={onView3D}>
              <CameraIcon />
              Ver em 3D na minha mesa
              <span>AR</span>
            </button>
            <p className="sheet-cta-note">
              Abre a câmera e ancora o prato em escala 1:1.
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
