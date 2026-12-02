/**
 * Parcours guidé « la coupe à ton nom » (enfants, impression 3D, niveau Débutant) : une petite
 * coupe sur un pied, avec le prénom de l'enfant en relief sur le socle.
 *
 * Démarche : tout le volume se construit avec l'outil Forme (boîte, cylindre, cônes ajoutés ou
 * creusés, positionnés par des coordonnées), puis le prénom est écrit avec l'outil Texte dans une
 * esquisse posée sur l'avant du socle et sorti de 1 mm par une extrusion. On termine dans l'onglet
 * Fabrication : plateau d'impression, fichier 3MF, enregistrement.
 *
 * Cotes (mm) ; repère : X largeur, Y profondeur (avant du socle en Y = −18), Z hauteur.
 * - Socle : boîte 60 × 36 × 15, coin en (−30 ; −18 ; 0) : son centre est sur l'origine.
 * - Pied : cylindre Ø 16 × 25, base en (0 ; 0 ; 15).
 * - Coupe : cône Ø 20 → Ø 50, hauteur 30, base en (0 ; 0 ; 40) : haut de la coupe à 70.
 * - Creux : cône creusé Ø 18 → Ø 46, hauteur 28, base en (0 ; 0 ; 43) : fond de 3 mm, paroi de
 *   2,5 mm (même pente que la coupe), il dépasse le haut de 1 mm pour bien ouvrir la coupe.
 * - Prénom : texte de 7 mm (majuscules) sur la face avant du socle, en relief de 1 mm.
 * La coupe déborde du pied de 2 mm seulement : elle s'imprime sans support, socle sur le plateau.
 * Vérifié dans l'application : une seule pièce, volume sans le texte 45 727 mm³ (≈ 57 g de PLA plein).
 */
import type { AppState } from '../app/state';
import type { ExtrudeFeature, Part, PrimitiveFeature, SketchFeature, SketchParams } from '../domain/model';
import type { TutorialStep } from './types';

const near = (a: number, b: number, tol = 1e-3) => Math.abs(a - b) <= tol;

function activePart(s: AppState): Part | undefined {
  return s.doc.parts.find((p) => p.id === s.activePartId);
}

function primitives(part: Part | undefined): PrimitiveFeature[] {
  return part?.features.filter((f): f is PrimitiveFeature => f.type === 'primitive') ?? [];
}

function sketches(part: Part | undefined): SketchFeature[] {
  return part?.features.filter((f): f is SketchFeature => f.type === 'sketch') ?? [];
}

/** Forme de la pièce active : `shape`, ajoutée ou creusée, ces dimensions, base ou coin en `at`. */
function hasShape(
  s: AppState,
  shape: 'box' | 'cylinder' | 'cone',
  operation: 'add' | 'cut',
  dims: { width?: number; depth?: number; height: number; diameter?: number; topDiameter?: number },
  at: [number, number, number],
): PrimitiveFeature | undefined {
  return primitives(activePart(s)).find((f) => {
    const p = f.params;
    return (
      p.shape === shape &&
      p.operation === operation &&
      near(p.height, dims.height) &&
      (dims.width === undefined || near(p.width, dims.width)) &&
      (dims.depth === undefined || near(p.depth, dims.depth)) &&
      (dims.diameter === undefined || near(p.diameter, dims.diameter)) &&
      (dims.topDiameter === undefined || near(p.topDiameter ?? 0, dims.topDiameter)) &&
      near(p.position.x, at[0]) &&
      near(p.position.y, at[1]) &&
      near(p.position.z, at[2])
    );
  });
}

const socle = (s: AppState) => hasShape(s, 'box', 'add', { width: 60, depth: 36, height: 15 }, [-30, -18, 0]);
const pied = (s: AppState) => hasShape(s, 'cylinder', 'add', { diameter: 16, height: 25 }, [0, 0, 15]);
const coupe = (s: AppState) => hasShape(s, 'cone', 'add', { diameter: 20, topDiameter: 50, height: 30 }, [0, 0, 40]);
const creux = (s: AppState) => hasShape(s, 'cone', 'cut', { diameter: 18, topDiameter: 46, height: 28 }, [0, 0, 43]);

/** Volume de la pièce active si elle est d'un seul morceau. */
function volume(s: AppState): number | null {
  const part = activePart(s);
  const a = part ? s.display[part.id]?.result.analysis : null;
  return a && a.solidCount === 1 ? a.volume : null;
}

/** Volume d'un tronc de cône de rayons r et R, de hauteur h. */
const frustum = (r: number, R: number, h: number) => ((Math.PI * h) / 3) * (r * r + r * R + R * R);
const SOCLE = 60 * 36 * 15;
const PIED = Math.PI * 8 * 8 * 25;
const COUPE = frustum(10, 25, 30);
/** Le creux ne retire de la matière que jusqu'au haut de la coupe (Z = 70) : Ø 18 → Ø 45 sur 27 mm. */
const CREUX = frustum(9, 22.5, 27);
const COUPE_CREUSE = SOCLE + PIED + COUPE - CREUX;

/** Esquisse posée sur la face avant du socle (côté Y−). */
const onFront = (sk: SketchParams, s: AppState) => {
  const box = socle(s);
  return sk.support.kind === 'face' && !!box && sk.support.ref.featureId === box.id && sk.support.ref.entityId === 'y-';
};

const hasText = (sk: SketchParams) => sk.entities.some((e) => e.type === 'text' && e.text.trim() !== '');

function sessionSketch(s: AppState): SketchParams | null {
  return s.mode.kind === 'sketch' ? s.mode.session.sketch : null;
}

/** Esquisse terminée du prénom : sur l'avant du socle, avec un texte. */
const nameSketches = (s: AppState) => sketches(activePart(s)).filter((f) => onFront(f.params, s) && hasText(f.params));

/** Pièces posées sur les plateaux d'impression. */
const printItems = (s: AppState) => (s.doc.fabrication?.print.plates ?? []).flatMap((p) => p.items);

const FORM_HELP = 'Dans **Forme**, la **position** d’un cylindre ou d’un cône est le **centre de sa base** (le rond du bas). Mets bien **0** dans les cases qui ne sont pas données.';

export const CUP_TUTORIAL: TutorialStep[] = [
  {
    id: 'intro',
    title: 'La coupe à ton nom',
    body: [
      'Objectif : une **petite coupe** sur un **pied**, avec **ton prénom** en relief sur le socle, à **imprimer en 3D**.',
      'On l’assemble avec des **formes toutes faites** : une boîte pour le socle, un cylindre pour le pied, un cône pour la coupe et un autre cône pour la creuser. Puis tu écris ton prénom.',
      'Les nombres sont des **millimètres**. Chaque étape se valide toute seule. « Suivant » pour commencer !',
    ],
  },
  {
    id: 'socle',
    title: '1. Le socle',
    body: [
      'Clique sur **Forme**, choisis **Boîte**. Largeur (X) **60**, profondeur (Y) **36**, hauteur (Z) **15**.',
      'Pour que le centre du socle soit sur l’origine, mets son **coin** en X **−30**, Y **−18**, Z **0**. Clique sur **Valider**.',
    ],
    target: 'tool-primitive',
    check: (s) => !!socle(s),
  },
  {
    id: 'pied',
    title: '2. Le pied',
    body: [
      '**Forme** › **Cylindre** : diamètre **16**, hauteur **25**.',
      'Pose-le **sur** le socle : position X **0**, Y **0**, Z **15** (la hauteur du socle). **Valider**.',
      FORM_HELP,
    ],
    target: 'tool-primitive',
    check: (s) => !!pied(s),
  },
  {
    id: 'coupe',
    title: '3. La coupe',
    body: [
      '**Forme** › **Cône** : diamètre du bas **20**, diamètre du haut **50**, hauteur **30**. Le cône s’évase vers le haut, comme une coupe.',
      'Pose-le sur le pied : position X **0**, Y **0**, Z **40** (15 de socle + 25 de pied). **Valider**.',
    ],
    target: 'tool-primitive',
    check: (s) => !!coupe(s),
  },
  {
    id: 'creux',
    title: '4. Creuser la coupe',
    body: [
      '**Forme** › **Cône** › **Creuser** : diamètre du bas **18**, du haut **46**, hauteur **28**, position X **0**, Y **0**, Z **43**.',
      'Ce cône un peu plus petit enlève l’intérieur : il reste un **fond de 3 mm** et une **paroi de 2,5 mm**. Il dépasse un peu en haut pour bien ouvrir la coupe. **Valider**.',
    ],
    target: 'tool-primitive',
    check: (s) => {
      const v = volume(s);
      // Coupe creusée (le prénom en relief, ajouté ensuite, n'ajoute que quelques centaines de mm³).
      return !!creux(s) && v !== null && v > COUPE_CREUSE - 1 && v < COUPE_CREUSE + 2000;
    },
  },
  {
    id: 'sketch-front',
    title: '5. Dessiner sur l’avant du socle',
    body: [
      'Clique sur **FACE** dans le petit cube en bas à gauche : tu vois la coupe de face.',
      '**Double-clique sur l’avant du socle** (le grand rectangle du bas) : une esquisse s’ouvre sur cette face.',
    ],
    check: (s) => {
      const sk = sessionSketch(s);
      return (sk !== null && onFront(sk, s)) || sketches(activePart(s)).some((f) => onFront(f.params, s));
    },
  },
  {
    id: 'text',
    title: '6. Écrire ton prénom',
    body: [
      'Choisis l’outil **Texte** (dans la flèche à côté des outils de dessin s’il n’est pas visible).',
      'À droite, dans « Texte à poser », écris **ton prénom**, et mets **7** dans « Hauteur des majuscules ».',
      'Clique sur le socle, **à gauche**, un peu **au-dessus du bas** : c’est le coin en bas à gauche de la première lettre. Les lettres doivent rester **sur le socle**. Si ton prénom est long, mets une hauteur de **5** ou **6**.',
    ],
    target: 'sk-text',
    check: (s) => {
      const sk = sessionSketch(s);
      return (sk !== null && onFront(sk, s) && hasText(sk)) || nameSketches(s).length > 0;
    },
  },
  {
    id: 'finish-sketch',
    title: '7. Terminer l’esquisse',
    body: [
      'Pour déplacer le texte, clique-le avec **Sélection** et fais-le glisser. Quand il est bien placé, clique sur **Terminer l’esquisse**, à droite.',
    ],
    check: (s) => s.mode.kind !== 'sketch' && nameSketches(s).length > 0,
  },
  {
    id: 'relief',
    title: '8. Le prénom en relief',
    body: [
      'Clique sur **Extrusion** : l’esquisse du prénom est choisie. Tape **1** dans « Longueur » : les lettres sortent de **1 mm** du socle.',
      'Clique sur **Valider**. Tourne la vue (glisser avec la souris) pour admirer ton prénom !',
    ],
    target: 'tool-extrude',
    check: (s) => {
      const v = volume(s);
      const ids = new Set(nameSketches(s).map((f) => f.id));
      const extruded = activePart(s)?.features.some((f): f is ExtrudeFeature => f.type === 'extrude' && ids.has(f.params.sketchId) && near(f.params.distance, 1, 0.5));
      return !!extruded && v !== null && v > COUPE_CREUSE + 1;
    },
  },
  {
    id: 'fabrication',
    title: '9. L’onglet Fabrication',
    body: ['La coupe est dessinée. Pour la fabriquer, clique sur l’onglet **Fabrication**, en haut à gauche.'],
    target: 'tab-fabrication',
    check: (s) => s.workspace === 'fabrication',
  },
  {
    id: 'plate',
    title: '10. Sur le plateau de l’imprimante',
    body: [
      'Clique sur **Impression 3D** : la vue montre le plateau de l’imprimante.',
      'À gauche, dans « **Ajouter une pièce…** », choisis ta coupe : elle se pose sur son socle. C’est le bon sens, elle s’imprime **sans support**.',
    ],
    target: 'fab-print',
    check: (s) => printItems(s).some((i) => i.copies >= 1),
  },
  {
    id: 'export',
    title: '11. Le fichier pour l’imprimante',
    body: [
      'Clique sur **Exporter 3MF** : c’est le fichier à ouvrir dans le logiciel de l’imprimante (PrusaSlicer, Bambu Studio, Cura…), qui découpe la coupe en fines couches.',
      'Avec un adulte, choisis du **PLA** et un **remplissage de 15 %** : compte une à deux heures d’impression.',
    ],
    target: 'fab-export-3mf',
  },
  {
    id: 'save',
    title: '12. Enregistrer',
    body: ['Clique sur **Fichier → Enregistrer** (ou Ctrl+S) pour garder ta coupe dans **Mes projets**.'],
    check: (s) => s.project.savedRevision === s.revision && s.project.savedAt !== null,
  },
  {
    id: 'end',
    title: 'Bravo, champion !',
    body: [
      'Ta coupe est prête à imprimer. Quand elle sort de l’imprimante, attends qu’elle refroidisse avant de la décoller du plateau.',
      'Pour aller plus loin : double-clique sur une forme dans l’historique pour changer ses cotes (une coupe plus large, un pied plus haut…) : tout se recalcule, même ton prénom.',
    ],
  },
];
