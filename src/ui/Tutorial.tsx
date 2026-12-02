import { useEffect, useRef, useState } from 'preact/hooks';
import { allows } from '../app/levels';
import { TUTORIALS, tutorialById } from '../tutorials';
import { useAppState, useController } from './context';
import { Button, IconButton } from './components/controls';
import { Icon } from './icons';
import { CatFigure } from './Mascot';

function RichText({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return <>{parts.map((p, i) => (i % 2 === 1 ? <strong key={i}>{p}</strong> : p))}</>;
}

const visible = (el: HTMLElement | null): boolean => !!el && el.getClientRects().length > 0;

/**
 * Élément à mettre en évidence pour l'identifiant `target` : le bouton s'il est visible ; s'il est
 * rangé dans le menu ▾ de son secteur, l'entrée du menu ouvert, sinon le bouton ▾ qui l'ouvre.
 */
function highlightable(target: string): HTMLElement | null {
  const el = document.getElementById(target);
  if (visible(el)) return el;
  const menuId = target.replace(/^(tool|sk)-/, '$1-menu-');
  const item = menuId !== target ? document.getElementById(menuId) : null;
  if (visible(item)) return item;
  const toggle = el?.closest('.sector')?.querySelector<HTMLElement>('.split-toggle') ?? null;
  return visible(toggle) ? toggle : null;
}

/** Choix du parcours guidé. */
function TutorialChooser({ showCat }: { showCat: boolean }) {
  const c = useController();
  const level = useAppState((s) => s.level);
  const tours = TUTORIALS.filter((t) => t.id === 'plate' || allows(level, `tutorial:${t.id}`));
  return (
    <section class="tutorial" aria-labelledby="tutorial-title" aria-live="polite">
      <div class="tutorial-header">
        <Icon name="graduation" />
        <span>Parcours guidés</span>
        <span class="spacer" />
        <IconButton icon="close" label="Quitter le parcours guidé" small onClick={() => c.closeTutorial()} />
      </div>
      <div class={`tutorial-body${showCat ? ' with-cat' : ''}`}>
        {showCat ? <CatFigure mood="tip" size={64} animated decorative class="tutorial-cat" /> : null}
        <div>
          <h3 id="tutorial-title">Parcours guidés</h3>
          <ul class="tutorial-choices">
            {tours.map((t) => (
              <li key={t.id}>
                <button type="button" class="tutorial-choice" onClick={() => c.startTutorial(t.id)}>
                  <strong>{t.title}</strong>
                  <span>{t.description}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Tutorial() {
  const c = useController();
  const tutorial = useAppState((s) => s.tutorial);
  const steps = tutorial?.id ? tutorialById(tutorial.id).steps : [];
  const stepIndex = tutorial?.step ?? 0;
  const step = steps[stepIndex];
  const done = useAppState((s) => (step?.check ? step.check(s) : false));
  const showCat = useAppState((s) => !s.mascot.hidden);
  // La fenêtre se déplace en glissant son titre, pour ne pas cacher ce qu'il faut cliquer.
  const [shift, setShift] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; from: { x: number; y: number } } | null>(null);
  const onDragStart = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button') || e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, from: shift };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onDragMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    // La fenêtre reste dans l'écran (au moins son titre).
    const x = Math.max(-window.innerWidth + 120, Math.min(window.innerWidth - 120, d.from.x + e.clientX - d.x));
    const y = Math.max(-window.innerHeight + 120, Math.min(80, d.from.y + e.clientY - d.y));
    setShift({ x, y });
  };
  const onDragEnd = () => {
    drag.current = null;
  };

  useEffect(() => {
    const target = tutorial && step?.target;
    if (!target) return;
    // Le bouton peut apparaître plus tard (barre d'esquisse), être rangé dans le menu ▾ d'un
    // secteur regroupé, ou perdre sa classe quand la barre se redessine : on le recherche
    // régulièrement et on met en évidence ce que l'utilisateur peut cliquer.
    let lit: HTMLElement | null = null;
    const light = () => {
      const el = highlightable(target);
      if (el !== lit) lit?.classList.remove('tutorial-target');
      el?.classList.add('tutorial-target');
      lit = el;
    };
    light();
    const timer = window.setInterval(light, 300);
    return () => {
      window.clearInterval(timer);
      lit?.classList.remove('tutorial-target');
    };
  }, [tutorial, step?.target, done]);

  if (!tutorial) return null;
  if (!tutorial.id) return <TutorialChooser showCat={showCat} />;
  if (!step) return null;
  const last = stepIndex === steps.length - 1;
  return (
    <section class="tutorial" aria-labelledby="tutorial-title" aria-live="polite" style={shift.x || shift.y ? { transform: `translate(${shift.x}px, ${shift.y}px)` } : undefined}>
      <div class="tutorial-progress" aria-hidden="true">
        <span style={{ width: `${((stepIndex + (done ? 1 : 0)) / steps.length) * 100}%` }} />
      </div>
      <div class="tutorial-header tutorial-drag" title="Glisser pour déplacer la fenêtre" onPointerDown={onDragStart} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd}>
        <Icon name="graduation" />
        <span>
          {tutorialById(tutorial.id).title} · étape {stepIndex + 1} / {steps.length}
        </span>
        <span class="spacer" />
        <IconButton icon="close" label="Quitter le parcours guidé" small onClick={() => c.closeTutorial()} />
      </div>
      <div class={`tutorial-body${showCat ? ' with-cat' : ''}`}>
        {showCat ? <CatFigure mood={done ? 'happy' : 'tip'} size={64} animated decorative class="tutorial-cat" /> : null}
        <div>
          <h3 id="tutorial-title">{step.title}</h3>
          {step.body.map((p) => (
            <p key={p}>
              <RichText text={p} />
            </p>
          ))}
        </div>
      </div>
      <div class="tutorial-footer">
        {done ? (
          <span class="done">
            <Icon name="ok" /> Étape validée
          </span>
        ) : (
          <span class="spacer" style={{ flex: 1 }} />
        )}
        {stepIndex > 0 ? (
          <Button small onClick={() => c.setTutorialStep(stepIndex - 1)}>
            Précédent
          </Button>
        ) : (
          <Button small onClick={() => c.startTutorial()}>
            Autres parcours
          </Button>
        )}
        {last ? (
          <Button small variant="primary" onClick={() => c.closeTutorial()}>
            Terminer
          </Button>
        ) : (
          <Button small variant={done || !step.check ? 'primary' : 'default'} onClick={() => c.setTutorialStep(stepIndex + 1)}>
            {done || !step.check ? 'Suivant' : 'Passer'}
          </Button>
        )}
      </div>
    </section>
  );
}
