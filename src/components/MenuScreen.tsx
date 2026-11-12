import { useMemo, useState, type CSSProperties } from 'react';
import { categories, dishes, formatPrice, type Category, type Dish } from '../data/menu';
import type { Thumbnails } from '../hooks/useThumbnails';
import {
  ArrowDownIcon,
  ChevronRightIcon,
  CubeIcon,
  RulerIcon,
} from './Icons';

interface MenuScreenProps {
  thumbnails: Thumbnails;
  onOpenDish: (id: string) => void;
  hiddenFromAssistive?: boolean;
}

type Filter = 'Tudo' | Category;

function dishStyle(dish: Dish): CSSProperties {
  return {
    '--glow': dish.palette.glow,
    '--plate': dish.palette.plate,
  } as CSSProperties;
}

export function MenuScreen({ thumbnails, onOpenDish, hiddenFromAssistive = false }: MenuScreenProps) {
  const [filter, setFilter] = useState<Filter>('Tudo');
  const featured = dishes.find((dish) => dish.id === 'burger') ?? dishes[0];
  const visible = useMemo(
    () => (filter === 'Tudo' ? dishes : dishes.filter((dish) => dish.category === filter)),
    [filter],
  );

  const scrollToMenu = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('cardapio')?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="page" aria-hidden={hiddenFromAssistive || undefined}>
      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            className="brand"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Távola — início"
          >
            <span className="brand-mark">T</span>
            <span className="brand-word">TÁVOLA</span>
          </button>
          <span className="header-tag">
            <CubeIcon />
            Cardápio AR
          </span>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <span className="hero-eyebrow">Cardápio imersivo · escala 1:1</span>
            <h1 id="hero-title">
              Veja antes
              <br />
              de <em>provar.</em>
            </h1>
            <p className="hero-lede">
              Escolha um prato e peça para ver em 3D. A câmera abre e o prato aparece em
              tamanho real, ancorado na sua mesa — do jeito que vai chegar.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn-primary" onClick={scrollToMenu}>
                Explorar o cardápio
                <ArrowDownIcon />
              </button>
              <span className="hero-proof">
                <i aria-hidden="true" />
                Funciona no celular
              </span>
            </div>
            <ol className="hero-steps">
              <li>
                <b>01</b>
                <span>Escolha o prato</span>
              </li>
              <li>
                <b>02</b>
                <span>Aponte a câmera</span>
              </li>
              <li>
                <b>03</b>
                <span>Veja em tamanho real</span>
              </li>
            </ol>
          </div>

          <div className="hero-visual">
            <span className="hero-orbit" aria-hidden="true" />
            <span className="hero-orbit is-inner" aria-hidden="true" />
            <span className="hero-glow" aria-hidden="true" />
            {thumbnails[featured.id] ? (
              <img
                className="hero-dish"
                src={thumbnails[featured.id]}
                alt={`${featured.name} em 3D`}
              />
            ) : (
              <span className="hero-empty" aria-hidden="true" />
            )}
            <span className="hero-note">
              <RulerIcon />
              1 cm no prato = 1 cm na sua mesa
            </span>
          </div>
        </section>

        <section className="menu-section" id="cardapio" aria-labelledby="menu-title">
          <div className="section-head">
            <div>
              <span className="section-kicker">Seleção da casa</span>
              <h2 id="menu-title">O cardápio</h2>
            </div>
            <span className="section-count">{dishes.length} criações · 3D em todas</span>
          </div>

          <div className="tabs" role="group" aria-label="Filtrar por categoria">
            {(['Tudo', ...categories] as Filter[]).map((category) => (
              <button
                key={category}
                type="button"
                className="tab"
                aria-pressed={filter === category}
                onClick={() => setFilter(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="dish-grid">
            {visible.map((dish) => {
              const thumb = thumbnails[dish.id];
              return (
                <button
                  key={dish.id}
                  type="button"
                  className="dish-card"
                  style={dishStyle(dish)}
                  onClick={() => onOpenDish(dish.id)}
                  aria-label={`Ver ${dish.name} em 3D`}
                >
                  <div className="dish-media">
                    {thumb ? (
                      <img src={thumb} alt="" loading="lazy" />
                    ) : (
                      <span className="dish-ghost" aria-hidden="true" />
                    )}
                    {dish.badge && <span className="dish-badge">{dish.badge}</span>}
                    <span className="dish-3d">
                      <CubeIcon />
                      3D
                    </span>
                  </div>
                  <div className="dish-body">
                    <div className="dish-top">
                      <h3>{dish.name}</h3>
                      <span className="price">{formatPrice(dish.price)}</span>
                    </div>
                    <p className="dish-tagline">{dish.tagline}</p>
                    <div className="dish-meta">
                      <RulerIcon />
                      <span>{dish.realSize}</span>
                      <ChevronRightIcon className="chev" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <span>TÁVOLA · cozinha de autor</span>
        <span className="footer-note">
          Modelos 3D gerados em tempo real · toque em um prato para ver na mesa
        </span>
        <span className="footer-link">Android · Chrome&nbsp;&nbsp;/&nbsp;&nbsp;iPhone · Safari</span>
      </footer>
    </div>
  );
}
