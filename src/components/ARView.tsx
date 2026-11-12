import { useCallback, useEffect, useRef, useState } from 'react';
import { getARCapability, ARExperience, type ARCapability, type ARPhase } from '../three/ar';
import type { Dish } from '../data/menu';
import {
  ArrowLeftIcon,
  CameraIcon,
  CloseIcon,
  PinIcon,
  RotateIcon,
  RulerIcon,
} from './Icons';

interface ARViewProps {
  dish: Dish;
  onClose: () => void;
}

function describeCameraError(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return 'O acesso à câmera foi bloqueado. Libere a permissão de câmera nas configurações do navegador e tente novamente.';
      case 'NotFoundError':
        return 'Nenhuma câmera foi encontrada neste dispositivo.';
      case 'NotReadableError':
        return 'A câmera está sendo usada por outro aplicativo. Feche-o e tente novamente.';
      default:
        break;
    }
  }
  return 'Não foi possível abrir a câmera. Verifique as permissões do navegador e tente novamente.';
}

const hints: Record<ARPhase, { title: string; text: string }> = {
  starting: { title: 'Abrindo a câmera', text: 'Permita o acesso quando o navegador solicitar.' },
  scanning: {
    title: 'Aponte para a mesa',
    text: 'Mova o celular devagar até aparecer o marcador. Toque na superfície para servir.',
  },
  placed: {
    title: 'Prato servido em escala 1:1',
    text: 'Gire o prato ou toque em reposicionar para colocá-lo em outro ponto da mesa.',
  },
  camera: {
    title: 'Modo câmera · escala 1:1',
    text: 'Arraste o prato para girar. Para AR completo com ancoragem na mesa, use o Chrome no Android.',
  },
  studio: {
    title: 'Prévia em escala real',
    text: 'A câmera não está disponível, mas o prato abaixo mantém as dimensões reais.',
  },
  error: {
    title: 'Câmera indisponível',
    text: 'Você ainda pode explorar o prato na prévia em escala real.',
  },
};

export function ARView({ dish, onClose }: ARViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const controllerRef = useRef<ARExperience | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [phase, setPhase] = useState<ARPhase>('starting');
  const [capability, setCapability] = useState<ARCapability | null>(null);
  const [gate, setGate] = useState(false);
  const [error, setError] = useState('');
  const [rendererFailed, setRendererFailed] = useState(false);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!canvas || !video || !overlay) return;

    document.documentElement.classList.add('ar-open');
    let cancelled = false;

    let controller: ARExperience;
    try {
      controller = new ARExperience(canvas, dish.id, {
        onPhase: (next) => {
          if (!cancelled) setPhase(next);
        },
        onEnd: () => {
          if (!cancelled) onCloseRef.current();
        },
      });
    } catch {
      setRendererFailed(true);
      setCapability('none');
      setError(
        'Seu navegador não conseguiu iniciar o WebGL necessário para a visualização em 3D.',
      );
      setPhase('error');
      setGate(true);
      document.documentElement.classList.remove('ar-open');
      return () => {
        document.documentElement.classList.remove('ar-open');
      };
    }
    controllerRef.current = controller;

    const attempt = async () => {
      const detected = await getARCapability();
      if (cancelled) return;
      setCapability(detected);

      if (detected === 'none') {
        setGate(true);
        return;
      }

      if (detected === 'webxr') {
        try {
          await controller.startXR(overlay);
          return;
        } catch {
          if (cancelled) return;
          try {
            await controller.startCamera(video);
            return;
          } catch (cameraError) {
            if (cancelled) return;
            setError(describeCameraError(cameraError));
            setGate(true);
            return;
          }
        }
      }

      try {
        await controller.startCamera(video);
      } catch (cameraError) {
        if (cancelled) return;
        setError(describeCameraError(cameraError));
        setGate(true);
      }
    };

    void attempt();

    return () => {
      cancelled = true;
      document.documentElement.classList.remove('ar-open');
      controller.dispose();
      controllerRef.current = null;
    };
  }, [dish.id]);

  const retry = useCallback(async () => {
    const controller = controllerRef.current;
    const overlay = overlayRef.current;
    const video = videoRef.current;
    if (!controller || !overlay || !video) return;

    setGate(false);
    setError('');
    setPhase('starting');

    try {
      if (capability === 'webxr') {
        await controller.startXR(overlay);
      } else if (capability === 'camera') {
        await controller.startCamera(video);
      } else {
        controller.startStudio();
      }
    } catch (caught) {
      if (capability === 'webxr') {
        try {
          await controller.startCamera(video);
          return;
        } catch {
          // segue para o painel de erro
        }
      }
      setError(describeCameraError(caught));
      setGate(true);
    }
  }, [capability]);

  const preview = useCallback(() => {
    setGate(false);
    setError('');
    controllerRef.current?.startStudio();
  }, []);

  const rotate = useCallback(() => {
    controllerRef.current?.rotate(45);
  }, []);

  const reposition = useCallback(() => {
    controllerRef.current?.reposition();
  }, []);

  const hint = hints[phase];
  const isFlat = phase === 'camera' || phase === 'studio';

  return (
    <div className={`ar-screen ${isFlat ? 'is-flat' : ''} ${phase === 'studio' ? 'is-studio' : ''}`}>
      <div className="ar-backdrop" aria-hidden="true" />
      <video ref={videoRef} className="ar-video" playsInline muted aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="ar-canvas"
        aria-label={`Visualização em realidade aumentada de ${dish.name}`}
      />

      <div className="ar-ui" ref={overlayRef}>
        <header className="ar-top">
          <button
            type="button"
            ref={closeButtonRef}
            className="ar-icon"
            onClick={onClose}
            aria-label="Voltar ao prato"
          >
            <ArrowLeftIcon />
          </button>
          <span className="ar-scale">
            <RulerIcon />
            Escala 1:1
          </span>
          <button type="button" className="ar-icon" onClick={onClose} aria-label="Fechar visualização">
            <CloseIcon />
          </button>
        </header>

        <div className="ar-heading">
          <span>
            {dish.category} · {dish.realSize}
          </span>
          <strong>{dish.name}</strong>
        </div>

        <footer className="ar-bottom">
          {phase !== 'starting' && (
            <div className="ar-hint" role="status">
              <strong>{hint.title}</strong>
              <span>{hint.text}</span>
              {phase === 'studio' && <em>Prévia sem câmera</em>}
            </div>
          )}
          <div className="ar-actions">
            {phase === 'placed' && (
              <button type="button" className="ar-action" onClick={reposition}>
                <PinIcon />
                Reposicionar
              </button>
            )}
            {isFlat || phase === 'placed' ? (
              <button type="button" className="ar-action is-primary" onClick={rotate}>
                <RotateIcon />
                Girar 45°
              </button>
            ) : null}
          </div>
          <p className="ar-legal">
            {isFlat ? 'Arraste sobre o prato para girar' : 'Use boa iluminação e mantenha o celular estável'}
          </p>
        </footer>
      </div>

      {phase === 'starting' && !gate && (
        <div className="ar-loading" role="status" aria-live="polite">
          <i className="loader" aria-hidden="true" />
          <p>Abrindo a câmera…</p>
          <span>Permita o acesso quando solicitado</span>
        </div>
      )}

      {gate && (
        <div className="ar-gate" role="dialog" aria-modal="true" aria-labelledby="ar-gate-title">
          <div className="ar-gate-card">
            <span className="ar-gate-icon">
              <CameraIcon />
            </span>
            <h2 id="ar-gate-title">
              {rendererFailed
                ? 'Visualização indisponível'
                : capability === 'none'
                  ? 'Câmera indisponível'
                  : 'Precisamos da câmera'}
            </h2>
            <p>
              {error ||
                (typeof window !== 'undefined' && !window.isSecureContext
                  ? 'A câmera só funciona em conexões seguras (HTTPS) ou em localhost. Você ainda pode ver o prato em escala real na prévia.'
                  : 'Este navegador não expôs a câmera ou o suporte a AR. No Android, use o Chrome atualizado; no iPhone, o modo câmera funciona no Safari.')}
            </p>
            <div className="ar-gate-actions">
              {capability !== 'none' && !rendererFailed && (
                <button type="button" className="btn-primary" onClick={() => void retry()}>
                  <CameraIcon />
                  Tentar novamente
                </button>
              )}
              {!rendererFailed && (
                <button type="button" className="btn-ghost" onClick={preview}>
                  <RulerIcon />
                  Ver em escala real
                </button>
              )}
              <button type="button" className="ar-gate-back" onClick={onClose}>
                Voltar ao prato
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
