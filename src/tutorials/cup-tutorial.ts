/**
 * Parcours guidé « la coupe à ton nom » (enfants, impression 3D, niveau Intermédiaire : il utilise
 * la révolution) : une petite coupe sur un pied, posée sur un socle qui porte le prénom de
 * l'enfant, en relief ou creusé.
 *
 * Démarche :
 * - le socle est un rectangle centré de 60 × 40 (cotes tapées au clavier), extrudé de 15 mm ;
 * - le pied et la coupe sont un seul profil dessiné au segment sur le plan XZ (de face), à droite
 *   de l'axe Z, puis tourné d'un tour complet (révolution) autour de cet axe ;
 * - le prénom est un texte écrit sur l'avant du socle, sorti de 1 mm (extrusion) ou creusé de 1 mm
 *   (poche).
 * Le profil se dessine en cliquant, aidé par la grille : il n'a pas besoin d'être exact, et chaque
 * enfant peut inventer sa forme. Profil proposé (X ; Z, en mm) : (0 ; 15), (5 ; 15), (5 ; 35),
 * (25 ; 55), (20 ; 55), (5 ; 40), (0 ; 40) : pied Ø 10 de 20 mm, coupe Ø 50 évasée à 45° (elle
 * s'imprime sans support), paroi de 5 mm à l'horizontale, fond plat. Vérifié dans l'application :
 * une seule pièce de 45 556 mm³ avant le prénom (≈ 56 g de PLA si elle était pleine).
 */
import type { AppState } from '../app/state';
import type { Feature, Part, SketchFeature, SketchParams } from '../domain/model';
import { extractProfiles } from '../sketch/profiles';
import type { TutorialStep } from './types';

const near = (a: number, b: number, tol = 1e-3) => Math.abs(a - b) <= tol;

function activePart(s: AppState): Part | undefined {
  return s.doc.parts.find((p) => p.id === s.activePartId);
}

function sketches(s: AppState): SketchFeature[] {
  return activePart(s)?.features.filter((f): f is SketchFeature => f.type === 'sketch') ?? [];
}

function sessionSketch(s: AppState): SketchParams | null {
  return s.mode.kind === 'sketch' ? s.mode.session.sketch : null;
}

/** L'esquisse en cours ou une esquisse terminée de la pièce vérifie `test`. */
const anySketch = (s: AppState, test: (sk: SketchParams) => boolean) => {
  const sk = sessionSketch(s);
  return (sk !== null && test(sk)) || sketches(s).some((f) => test(f.params));
};

const onPlane = (sk: SketchParams, plane: 'XY' | 'XZ') => sk.support.kind === 'plane' && sk.support.plane === plane;

/** Rectangle du socle : 60 × 40, centré sur l'origine. */
function isSocle(sk: SketchParams): boolean {
  if (!onPlane(sk, 'XY')) return false;
  const profile = extractProfiles(sk);
  if (!profile.ok || profile.regions.length !== 1) return false;
  const xs = sk.entities.flatMap((e) => (e.type === 'point' ? [e.x] : []));
  const ys = sk.entities.flatMap((e) => (e.type === 'point' ? [e.y] : []));
  if (!xs.length) return false;
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return near(x1 - x0, 60, 0.01) && near(y1 - y0, 40, 0.01) && near(x0 + x1, 0, 0.01) && near(y0 + y1, 0, 0.01);
}

/** Profil de la coupe : un contour fermé de segments sur le plan XZ. */
function isProfile(sk: SketchParams): boolean {
  if (!onPlane(sk, 'XZ')) return false;
  const profile = extractProfiles(sk);
  return profile.ok && profile.regions.length >= 1 && sk.entities.filter((e) => e.type === 'line').length >= 4;
}

const hasText = (sk: SketchParams) => sk.entities.some((e) => e.type === 'text' && e.text.trim() !== '');
/** Esquisse du prénom : un texte sur une face de la pièce. */
const isName = (sk: SketchParams) => sk.support.kind === 'face' && hasText(sk);

const featuresOf = (s: AppState): Feature[] => activePart(s)?.features ?? [];
const sketchIds = (s: AppState, test: (sk: SketchParams) => boolean) => new Set(sketches(s).filter((f) => test(f.params)).map((f) => f.id));

/** La pièce active est d'un seul morceau et aucune de ses étapes n'est en erreur. */
function healthy(s: AppState): boolean {
  const part = activePart(s);
  const result = part ? s.display[part.id]?.result : undefined;
  return !!result && result.analysis?.solidCount === 1 && result.statuses.every((st) => st.state !== 'error' && st.state !== 'blocked');
}

function volume(s: AppState): number {
  const part = activePart(s);
  return (part && s.display[part.id]?.result.analysis?.volume) || 0;
}

const SOCLE = 60 * 40 * 15;

/** Pièces posées sur les plateaux d'impression. */
const printItems = (s: AppState) => (s.doc.fabrication?.print.plates ?? []).flatMap((p) => p.items);

export const CUP_TUTORIAL: TutorialStep[] = [
  {
    id: 'intro',
    title: 'La coupe à ton nom',
    body: [
      'Objectif : une **petite coupe** sur un **pied**, posée sur un **socle** avec **ton prénom**, à **imprimer en 3D**.',
      'Le socle est un rectangle qu’on épaissit. Pour la coupe, on dessine **la moitié de sa silhouette**, puis on la fait **tourner** autour d’un axe, comme un potier sur son tour : c’est une **révolution**.',
      'Les nombres sont des **millimètres**. Chaque étape se valide toute seule. « Suivant » pour commencer !',
    ],
  },
  {
    id: 'sketch-xy',
    title: '1. Dessiner sur le sol',
    body: ['Clique sur **Esquisse**, puis choisis le **plan XY (dessus)** : c’est le sol, sur lequel on dessine le socle.'],
    target: 'tool-sketch',
    check: (s) => anySketch(s, (sk) => onPlane(sk, 'XY')),
  },
  {
    id: 'socle-rect',
    title: '2. Le rectangle du socle',
    body: [
      'Choisis l’outil **Rectangle centré** (dans la petite flèche ▾ s’il n’est pas visible). Clique sur l’**origine**, le petit rond au croisement des axes rouge et vert.',
      'Tape **60**, appuie sur **Tab**, tape **40**, puis **Entrée**.',
      'Si cette fenêtre cache l’origine, fais-la glisser par son titre.',
    ],
    target: 'sk-centerRectangle',
    check: (s) => anySketch(s, isSocle),
  },
  {
    id: 'socle-finish',
    title: '3. Terminer l’esquisse',
    body: ['Clique sur **Terminer l’esquisse**, à droite.'],
    check: (s) => s.mode.kind !== 'sketch' && sketches(s).some((f) => isSocle(f.params)),
  },
  {
    id: 'socle-extrude',
    title: '4. Épaissir le socle',
    body: ['Clique sur **Extrusion**, tape **15** dans « Longueur », puis **Valider** : le socle fait 15 mm de haut.'],
    target: 'tool-extrude',
    check: (s) => {
      const ids = sketchIds(s, isSocle);
      return featuresOf(s).some((f) => f.type === 'extrude' && ids.has(f.params.sketchId) && near(f.params.distance, 15)) && volume(s) >= SOCLE - 1;
    },
  },
  {
    id: 'sketch-xz',
    title: '5. Dessiner de face',
    body: [
      'Clique sur **Esquisse**, puis choisis le **plan XZ (face)** : on regarde le socle de face, et on va dessiner la silhouette de la coupe juste au-dessus.',
    ],
    target: 'tool-sketch',
    check: (s) => anySketch(s, (sk) => onPlane(sk, 'XZ')),
  },
  {
    id: 'profile',
    title: '6. La moitié de la coupe',
    body: [
      'Fais tourner la **molette** de la souris vers toi pour dézoomer : il faut de la place au-dessus du socle. Choisis l’outil **Segment**. On dessine **seulement la moitié droite** de la coupe, à droite de l’axe bleu (Z) : la révolution fera l’autre moitié.',
      'Clique ces points l’un après l’autre (X vers la droite, puis la hauteur) : **(0 ; 15)** sur l’axe, en haut du socle, puis **(5 ; 15)**, **(5 ; 35)** pour le pied, **(25 ; 55)** pour le bord de la coupe, **(20 ; 55)**, **(5 ; 40)** pour l’intérieur, **(0 ; 40)** sur l’axe, et **reclique sur le premier point** pour fermer.',
      'La grille aide à viser. Pas besoin d’être exact : tu peux inventer ta forme ! Il faut seulement que le contour soit **fermé**, qu’il commence et finisse **sur l’axe bleu**, et que le pied **touche le socle**.',
    ],
    target: 'sk-line',
    check: (s) => anySketch(s, isProfile),
  },
  {
    id: 'profile-finish',
    title: '7. Terminer l’esquisse',
    body: ['Clique sur **Terminer l’esquisse**.'],
    check: (s) => s.mode.kind !== 'sketch' && sketches(s).some((f) => isProfile(f.params)),
  },
  {
    id: 'revolve',
    title: '8. Faire tourner la silhouette',
    body: [
      'Clique sur **Révolution**. L’axe de rotation est « **Axe Y de l’esquisse (vertical)** » : c’est l’axe bleu, autour duquel tourne la silhouette. Laisse l’angle à **360°** (un tour complet).',
      'Clique sur **Valider** : la coupe et son pied apparaissent, posés sur le socle.',
      'Si un message dit que le profil coupe l’axe, double-clique ton esquisse dans l’historique et remets ses points du bon côté de l’axe bleu.',
    ],
    target: 'tool-revolve',
    check: (s) => {
      const ids = sketchIds(s, isProfile);
      return featuresOf(s).some((f) => f.type === 'revolve' && ids.has(f.params.sketchId) && near(f.params.angle, 360)) && healthy(s) && volume(s) > SOCLE + 500;
    },
  },
  {
    id: 'sketch-front',
    title: '9. Dessiner sur l’avant du socle',
    body: [
      'Clique sur **FACE** dans le petit cube en bas à gauche : tu vois la coupe de face.',
      '**Double-clique sur l’avant du socle** (le grand rectangle du bas) : une esquisse s’ouvre sur cette face.',
    ],
    check: (s) => anySketch(s, (sk) => sk.support.kind === 'face'),
  },
  {
    id: 'text',
    title: '10. Écrire ton prénom',
    body: [
      'Choisis l’outil **Texte** (dans la petite flèche ▾ s’il n’est pas visible).',
      'À droite, dans « Texte à poser », écris **ton prénom**, et mets **7** dans « Hauteur des majuscules ».',
      'Clique sur le socle, **à gauche**, un peu **au-dessus du bas** : c’est le coin en bas à gauche de la première lettre. Les lettres doivent rester **sur le socle**. Si ton prénom est long, mets une hauteur de **5** ou **6**.',
    ],
    target: 'sk-text',
    check: (s) => anySketch(s, isName),
  },
  {
    id: 'text-finish',
    title: '11. Terminer l’esquisse',
    body: [
      'Pour déplacer le texte, clique-le avec **Sélection** et fais-le glisser. Quand il est bien placé, clique sur **Terminer l’esquisse**.',
    ],
    check: (s) => s.mode.kind !== 'sketch' && sketches(s).some((f) => isName(f.params)),
  },
  {
    id: 'name-depth',
    title: '12. Prénom en relief ou creusé',
    body: [
      'Au choix :',
      '• **en relief** : clique sur **Extrusion**, tape **1** dans « Longueur » : les lettres sortent de 1 mm ;',
      '• **creusé** : clique sur **Poche**, choisis **Cotée** (pas « Traversante »), tape **1** et choisis le sens **Dans la matière** : les lettres s’enfoncent de 1 mm.',
      'Clique sur **Valider**, puis tourne la vue (glisser avec la souris) pour admirer ton prénom !',
    ],
    target: 'tool-extrude',
    check: (s) => {
      const ids = sketchIds(s, isName);
      const done = featuresOf(s).some(
        (f) =>
          (f.type === 'extrude' && ids.has(f.params.sketchId) && f.params.distance >= 0.5 && f.params.distance <= 2) ||
          (f.type === 'pocket' && ids.has(f.params.sketchId) && f.params.extent.kind === 'distance' && f.params.extent.distance >= 0.5 && f.params.extent.distance <= 2),
      );
      return done && healthy(s);
    },
  },
  {
    id: 'fabrication',
    title: '13. L’onglet Fabrication',
    body: ['La coupe est dessinée. Pour la fabriquer, clique sur l’onglet **Fabrication**, en haut à gauche.'],
    target: 'tab-fabrication',
    check: (s) => s.workspace === 'fabrication',
  },
  {
    id: 'plate',
    title: '14. Sur le plateau de l’imprimante',
    body: [
      'Clique sur **Impression 3D** : la vue montre le plateau de l’imprimante.',
      'À gauche, dans « **Ajouter une pièce…** », choisis ta coupe : elle se pose sur son socle. C’est le bon sens : elle s’imprime **sans support**.',
    ],
    target: 'fab-print',
    check: (s) => printItems(s).some((i) => i.copies >= 1),
  },
  {
    id: 'export',
    title: '15. Le fichier pour l’imprimante',
    body: [
      'Clique sur **Exporter 3MF** : c’est le fichier à ouvrir dans le logiciel de l’imprimante (PrusaSlicer, Bambu Studio, Cura…), qui découpe la coupe en fines couches.',
      'Avec un adulte, choisis du **PLA** et un **remplissage de 15 %** : compte une à deux heures d’impression.',
    ],
    target: 'fab-export-3mf',
  },
  {
    id: 'save',
    title: '16. Enregistrer',
    body: ['Clique sur **Fichier → Enregistrer** (ou Ctrl+S) pour garder ta coupe dans **Mes projets**.'],
    check: (s) => s.project.savedRevision === s.revision && s.project.savedAt !== null,
  },
  {
    id: 'end',
    title: 'Bravo, champion !',
    body: [
      'Ta coupe est prête à imprimer. Quand elle sort de l’imprimante, attends qu’elle refroidisse avant de la décoller du plateau.',
      'Pour aller plus loin : double-clique sur la silhouette dans l’historique et déplace ses points (une coupe plus large, un pied plus haut…) : tout se recalcule, même ton prénom.',
    ],
  },
];
