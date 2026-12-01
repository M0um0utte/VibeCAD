/**
 * Parcours guidé « la cabane à oiseaux » (enfants, découpe laser) : sept pièces de contreplaqué
 * 3 mm qui s'emboîtent par tenons et mortaises, montées au fur et à mesure dans la vue 3D.
 *
 * Démarche : chaque pièce se dessine à plat, comme sur la plaque de la découpeuse (outil Forme :
 * boîtes ajoutées ou creusées à des positions données, Répétition, Chanfrein), puis l'outil
 * Déplacer la tourne et la pose à sa place. Pour ajouter un tenon sur une pente à 45°, on tourne
 * la planche de 45° (la pente devient horizontale), on ajoute une boîte droite, puis on la remet
 * droite. La découpe laser remet chaque pièce à plat d'elle-même.
 *
 * Cotes (mm) ; repère : X largeur, Y profondeur (façade devant, en Y = 0), Z hauteur.
 * - Façade et dos (planche 110 × 184, coins du haut coupés à 54 : murs de 130, pentes à 45°) :
 *   fentes des côtés 3 × 20 en X = 5 et 102, Y = 30 et 90 ; fentes du plancher 20 × 3 en X = 25 et
 *   65, Y = 10 ; un tenon de toit 20 × 3 sur chaque pente, à 28 mm du coin du mur ; entrée Ø 30 en
 *   (55, 100) sur la façade. Debout : 90° autour de X, décalage Y = 3 (façade) ou 106 (dos).
 * - Côtés 120 × 100 (+ 4 languettes 20 × 3) : 90° autour de Y, décalage (5 ou 102 ; 0 ; 130).
 * - Plancher 94 × 100 (+ 4 languettes) : décalage (8 ; 0 ; 10).
 * - Toit fixe 100 × 130 : mortaises 20,2 × 3 pour les tenons des pignons, encoches ouvertes au bout
 *   du pan pour les tenons du faîte ; −45° autour de Y, décalage (−7 ; −12 ; 123).
 * - Toit qui s'ouvre 88 × 130 : mortaises 20,2 × 3, deux tenons de faîte 3 × 20 ; 45° autour de Y,
 *   décalage (55 ; −12 ; 185). Il se soulève perpendiculairement à sa pente : ses tenons du faîte
 *   sortent par les encoches ouvertes.
 * Vérifié avec la recherche de collisions : aucune pièce n'en traverse une autre une fois montée,
 * et chaque pan bute dès qu'on le décale de 0,2 mm (jeu ≤ 0,1 mm, plus le trait de coupe).
 */
import type { AppState } from '../app/state';
import type { MoveFeature, Part, PrimitiveFeature } from '../domain/model';
import type { TutorialStep } from './types';

const near = (a: number, b: number, tol = 1e-3) => Math.abs(a - b) <= tol;

/** Nom sans accents ni majuscules : « Façade » = « facade ». */
function plain(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

const named = (s: AppState, name: string): Part | undefined => s.doc.parts.find((p) => plain(p.name) === name);

function primitives(part: Part | undefined): PrimitiveFeature[] {
  return part?.features.filter((f): f is PrimitiveFeature => f.type === 'primitive') ?? [];
}

function moves(part: Part | undefined): MoveFeature[] {
  return part?.features.filter((f): f is MoveFeature => f.type === 'move') ?? [];
}

/** La pièce a une boîte de ces dimensions (en ajout ou creusée), à cette position si elle est donnée. */
function hasBox(part: Part | undefined, w: number, d: number, h: number | null, operation: 'add' | 'cut', at?: [number, number]): boolean {
  return primitives(part).some(
    (f) =>
      f.params.shape === 'box' &&
      f.params.operation === operation &&
      near(f.params.width, w) &&
      near(f.params.depth, d) &&
      (h === null || near(f.params.height, h)) &&
      (!at || (near(f.params.position.x, at[0]) && near(f.params.position.y, at[1]))),
  );
}

/** Pièces construites à partir d'une boîte de départ w × d × 3 (quel que soit leur nom). */
const withBox = (s: AppState, w: number, d: number) => s.doc.parts.filter((p) => hasBox(p, w, d, 3, 'add'));

function volume(s: AppState, part: Part | undefined): number | null {
  const a = part ? s.display[part.id]?.result.analysis : null;
  return a && a.solidCount === 1 ? a.volume : null;
}

/** Les pièces dont le volume vaut `v` (à 1 mm³ près). */
const partsWithVolume = (s: AppState, v: number) =>
  s.doc.parts.filter((p) => {
    const pv = volume(s, p);
    return pv !== null && near(pv, v, 1);
  });

/** Déplacement de la pièce qui tourne de `angle` degrés autour de `axis`. */
const turns = (part: Part | undefined, axis: 'X' | 'Y' | 'Z', angle: number) => moves(part).some((m) => m.params.axis === axis && near(m.params.angle, angle));

const PLANCHE = 110 * 184 * 3 - 2 * ((54 * 54) / 2) * 3;
const SLOT = 20 * 3 * 3;
/** Dos avec ses 6 fentes, puis avec ses 2 tenons de toit. */
const DOS_FENTES = PLANCHE - 6 * SLOT;
const DOS = DOS_FENTES + 2 * SLOT;
const FACADE = DOS - Math.PI * 15 * 15 * 3;
const COTE = 120 * 100 * 3 + 4 * SLOT;
const PLANCHER = 94 * 100 * 3 + 4 * SLOT;
/** Toit fixe : 2 mortaises 20,2 × 3 et 2 encoches du faîte de X = 87,6 au bout du pan (100). */
const TOIT_FIXE = 100 * 130 * 3 - 2 * 20.2 * 3 * 3 - 2 * (100 - 87.6) * 20 * 3;
const TOIT_MOBILE = 88 * 130 * 3 - 2 * 20.2 * 3 * 3 + 2 * SLOT;

/** Exemplaires à découper au laser d'une pièce. */
const laserCopies = (s: AppState, part: Part) => s.doc.fabrication?.laser.items.find((i) => i.partId === part.id)?.copies ?? 0;

const MOVE_HELP = 'Dans **Déplacer**, le **décalage** fait glisser la pièce et la **rotation** la fait tourner autour d’un axe. Mets bien **0** dans les cases qui ne sont pas données (le décalage X vaut 10 au départ).';

export const BIRDHOUSE_TUTORIAL: TutorialStep[] = [
  {
    id: 'intro',
    title: 'La cabane à oiseaux',
    body: [
      'Objectif : une **cabane à oiseaux** en **contreplaqué de 3 mm**, découpée au **laser**. Ses pièces **s’emboîtent** : des **tenons** (languettes) entrent dans des **mortaises** (fentes), comme un puzzle.',
      'Chaque pièce se dessine **à plat**, comme sur la plaque de la machine, puis on la **met en place** : la cabane se monte sous tes yeux. Il y a 7 pièces : dos, façade, deux côtés, plancher et deux pans de toit, dont un qui s’ouvre pour nettoyer le nid.',
      'Les nombres sont des **millimètres**. Chaque étape se valide toute seule. « Suivant » pour commencer !',
    ],
  },
  {
    id: 'name-back',
    title: '1. Nommer la première pièce « Dos »',
    body: [
      'À gauche, dans **Pièces**, clique sur les **trois points** à côté de « Pièce 1 », puis **Renommer**. Écris **Dos** et appuie sur **Entrée**.',
    ],
    check: (s) => !!named(s, 'dos'),
  },
  {
    id: 'back-board',
    title: '2. La planche',
    body: [
      'Clique sur **Forme**, choisis **Boîte**. Largeur (X) **110**, profondeur (Y) **184**, hauteur (Z) **3** : c’est l’épaisseur du contreplaqué. Laisse la position à 0 et clique sur **Valider**.',
    ],
    target: 'tool-primitive',
    check: (s) => withBox(s, 110, 184).length > 0,
  },
  {
    id: 'roof-corners',
    title: '3. Couper les coins pour le toit',
    body: [
      'Clique sur **Chanfrein**. Approche-toi d’un **coin du haut** de la planche avec la molette et clique sa **petite arête** (3 mm). Clique aussi celle de l’**autre coin du haut**.',
      'Longueur **54**, puis **Valider** : la planche a la forme d’une maison, avec des pentes à 45°.',
    ],
    target: 'tool-chamfer',
    check: (s) => withBox(s, 110, 184).some((p) => p.features.some((f) => f.type === 'chamfer' && f.params.edges.length >= 2 && near(f.params.distance, 54))),
  },
  {
    id: 'side-slot',
    title: '4. Une mortaise pour un côté',
    body: [
      '**Forme** › **Boîte** › **Creuser** : largeur **3**, profondeur **20** (laisse la hauteur). Position X **5**, Y **30**. **Valider** : une fente apparaît, pour une languette d’un côté.',
    ],
    target: 'tool-primitive',
    check: (s) => withBox(s, 110, 184).some((p) => hasBox(p, 3, 20, null, 'cut', [5, 30])),
  },
  {
    id: 'side-slots-grid',
    title: '5. Quatre mortaises d’un coup',
    body: [
      'Clique sur **Répétition** (la fente est cochée). **En ligne**, direction **X**, **2** exemplaires, espacement **97**.',
      'Coche **Deuxième direction (grille)** : direction **Y**, **2** exemplaires, espacement **60**. **Valider** : 4 fentes, deux de chaque côté.',
    ],
    target: 'tool-pattern',
    check: (s) => withBox(s, 110, 184).some((p) => p.features.some((f) => f.type === 'pattern' && !!f.params.second && f.params.count === 2 && f.params.second.count === 2)),
  },
  {
    id: 'floor-slots',
    title: '6. Les mortaises du plancher',
    body: [
      '**Forme** › **Boîte** › **Creuser** : largeur **20**, profondeur **3**, position X **25**, Y **10**. **Valider**.',
      'Puis une **Répétition** de cette fente : direction **X**, **2** exemplaires, espacement **40**. La planche a **6 fentes**.',
    ],
    target: 'tool-primitive',
    check: (s) => [DOS_FENTES, DOS, FACADE].some((v) => partsWithVolume(s, v).length > 0),
  },
  {
    id: 'turn-left',
    title: '7. Tourner la planche pour la pente gauche',
    body: [
      'Le toit sera tenu par des **tenons** sur les pentes. Mais une pente est en biais : on **tourne la planche**, comme sur l’établi, pour qu’elle soit bien à plat.',
      '**Déplacer** : décalage **0**, **0**, **0** ; rotation autour de **Z**, angle **-45** ; centre de rotation X **0**, Y **130** (le coin du mur). **Valider** : la pente gauche est maintenant horizontale, en haut.',
      MOVE_HELP,
    ],
    target: 'tool-move',
    check: (s) => withBox(s, 110, 184).some((p) => turns(p, 'Z', -45)),
  },
  {
    id: 'tenon-left',
    title: '8. Le tenon de la pente gauche',
    body: [
      '**Forme** › **Boîte** › **Ajouter** : **20** × **3** × **3**, position X **28**, Y **130**. **Valider** : une languette dépasse de la pente.',
      'Puis **Déplacer** pour remettre la planche droite : décalage **0**, rotation autour de **Z**, angle **45**, centre X **0**, Y **130**.',
    ],
    target: 'tool-primitive',
    check: (s) => withBox(s, 110, 184).some((p) => hasBox(p, 20, 3, 3, 'add', [28, 130]) && turns(p, 'Z', 45)),
  },
  {
    id: 'tenon-right',
    title: '9. Le tenon de la pente droite',
    body: [
      'Pareil de l’autre côté. **Déplacer** : rotation autour de **Z**, angle **45**, centre X **110**, Y **130**. Puis **Forme** › **Boîte** › **Ajouter** **20** × **3** × **3** en X **62**, Y **130**.',
      'Enfin **Déplacer** : rotation **Z**, angle **-45**, centre X **110**, Y **130**. La planche est droite, avec un tenon sur chaque pente.',
    ],
    target: 'tool-move',
    check: (s) => partsWithVolume(s, DOS).length > 0 || partsWithVolume(s, FACADE).length > 0,
  },
  {
    id: 'copy-front',
    title: '10. Copier le dos pour faire la façade',
    body: [
      'La façade est pareille, avec l’entrée en plus. Clique les **trois points** de « Dos », puis **Copier (pièce indépendante)**. Renomme la copie **Façade**.',
    ],
    check: (s) => !!named(s, 'facade') && withBox(s, 110, 184).length >= 2,
  },
  {
    id: 'stand-back',
    title: '11. Mettre le dos debout',
    body: [
      'Clique sur **Dos** dans la liste. **Déplacer** : décalage X **0**, Y **106**, Z **0** ; rotation autour de **X**, angle **90** ; centre **0**, **0**, **0**. **Valider** : le dos se lève, au fond de la cabane.',
    ],
    target: 'tool-move',
    check: (s) => partsWithVolume(s, DOS).some((p) => turns(p, 'X', 90)),
  },
  {
    id: 'entrance',
    title: '12. Percer l’entrée des oiseaux',
    body: [
      'Clique sur **Façade**. **Forme** › **Cylindre** › **Creuser** : diamètre **30** (la taille d’une mésange), position X **55**, Y **100**. **Valider**.',
    ],
    target: 'tool-primitive',
    check: (s) => partsWithVolume(s, FACADE).length > 0,
  },
  {
    id: 'stand-front',
    title: '13. Mettre la façade debout',
    body: ['**Déplacer** : décalage X **0**, Y **3**, Z **0** ; rotation autour de **X**, angle **90** ; centre **0**, **0**, **0**. **Valider** : la façade se lève devant.'],
    target: 'tool-move',
    check: (s) => partsWithVolume(s, FACADE).some((p) => turns(p, 'X', 90)),
  },
  {
    // Après la mise debout : une gravure reste dans le repère de son esquisse, elle ne suit pas
    // les déplacements faits ensuite.
    id: 'name',
    title: '14. Ton prénom sur la façade (facultatif)',
    body: [
      'Double-clique sur le **devant de la façade** (la face de l’entrée) : une esquisse s’ouvre. Choisis **Texte**, écris ton **prénom** (hauteur **12**) et clique **sous l’entrée**. **Terminer l’esquisse**, puis **Gravure** et **Valider** : le laser le gravera.',
      'Si tu n’en veux pas, clique sur **Passer**.',
    ],
    target: 'tool-engrave',
    check: (s) => [named(s, 'facade'), ...partsWithVolume(s, FACADE)].some((p) => !!p?.features.some((f) => f.type === 'engrave')),
  },
  {
    id: 'side',
    title: '15. Le côté gauche et ses languettes',
    body: [
      'Clique sur le **+** à côté de « Pièces », et nomme la pièce **Côté gauche**. **Forme** › **Boîte** : **120** × **100** × **3**, position Y **3**.',
      'Languette : **Forme** › **Boîte** › **Ajouter**, **20** × **3** × **3**, position X **20**, Y **0**. Puis une **Répétition** en grille : X **2** × **60** ; Y **2** × **103**.',
    ],
    target: 'part-add',
    check: (s) => partsWithVolume(s, COTE).length > 0,
  },
  {
    id: 'place-side',
    title: '16. Mettre le côté en place',
    body: [
      '**Déplacer** : décalage X **5**, Y **0**, Z **130** ; rotation autour de **Y**, angle **90** ; centre **0**, **0**, **0**. **Valider** : regarde les languettes entrer dans les fentes !',
    ],
    target: 'tool-move',
    check: (s) => partsWithVolume(s, COTE).some((p) => turns(p, 'Y', 90)),
  },
  {
    id: 'right-side',
    title: '17. Le côté droit',
    body: [
      'Copie le côté gauche (**trois points** › **Copier**) et renomme la copie **Côté droit**. Elle est au même endroit que l’original.',
      'Dans son historique, **double-clique** sur son **Déplacement**, change le décalage X : **102** au lieu de 5. **Valider** : il passe à droite.',
    ],
    check: (s) => {
      const sides = partsWithVolume(s, COTE);
      return sides.length >= 2 && sides.some((p) => moves(p).some((m) => near(m.params.translation.x, 102)));
    },
  },
  {
    id: 'floor',
    title: '18. Le plancher',
    body: [
      'Nouvelle pièce (**+**), nommée **Plancher**. **Forme** › **Boîte** : **94** × **100** × **3**, position Y **3**.',
      'Languette : **Forme** › **Boîte** › **Ajouter** **20** × **3** × **3** en X **17**, Y **0**. Puis une **Répétition** en grille : X **2** × **40** ; Y **2** × **103**.',
      'Mets-le en place : **Déplacer**, décalage X **8**, Y **0**, Z **10**, sans rotation.',
    ],
    target: 'part-add',
    check: (s) => partsWithVolume(s, PLANCHER).some((p) => moves(p).length > 0),
  },
  {
    id: 'roof-fixed',
    title: '19. Le pan de toit fixe',
    body: [
      'Nouvelle pièce, nommée **Toit fixe**. **Forme** › **Boîte** : **100** × **130** × **3**.',
      'Mortaise pour un tenon de pignon : **Boîte** › **Creuser** **20,2** × **3** en X **37,8**, Y **12**, puis **Répétition** direction **Y**, **2** × **103**. Le 0,2 de plus laisse juste la place d’entrer.',
      'Encoche du faîte : **Boîte** › **Creuser** **15** × **20** en X **87,6**, Y **30**, puis **Répétition** direction **Y**, **2** × **50**. Elle sort par le bout du pan : c’est une encoche ouverte.',
    ],
    target: 'part-add',
    check: (s) => partsWithVolume(s, TOIT_FIXE).length > 0,
  },
  {
    id: 'place-roof-fixed',
    title: '20. Poser le toit fixe',
    body: [
      '**Déplacer** : décalage X **-7**, Y **-12**, Z **123** ; rotation autour de **Y**, angle **-45** ; centre **0**, **0**, **0**. **Valider** : le pan se pose sur la pente gauche, les tenons des pignons passent dans ses mortaises.',
    ],
    target: 'tool-move',
    check: (s) => partsWithVolume(s, TOIT_FIXE).some((p) => turns(p, 'Y', -45)),
  },
  {
    id: 'roof-opening',
    title: '21. Le pan de toit qui s’ouvre',
    body: [
      'Nouvelle pièce, nommée **Toit qui s’ouvre**. **Forme** › **Boîte** : **88** × **130** × **3**.',
      'Mortaise : **Boîte** › **Creuser** **20,2** × **3** en X **29,7**, Y **12**, **Répétition** direction **Y**, **2** × **103**.',
      'Tenon du faîte : **Boîte** › **Ajouter** **3** × **20** × **3** en X **-3**, Y **30**, **Répétition** direction **Y**, **2** × **50**.',
    ],
    target: 'part-add',
    check: (s) => partsWithVolume(s, TOIT_MOBILE).length > 0,
  },
  {
    id: 'place-roof-opening',
    title: '22. Poser le toit qui s’ouvre',
    body: [
      '**Déplacer** : décalage X **55**, Y **-12**, Z **185** ; rotation autour de **Y**, angle **45** ; centre **0**, **0**, **0**. **Valider** : ses tenons du faîte entrent dans les encoches du toit fixe. La cabane est montée !',
    ],
    target: 'tool-move',
    check: (s) => partsWithVolume(s, TOIT_MOBILE).some((p) => turns(p, 'Y', 45)),
  },
  {
    id: 'laser-tab',
    title: '23. Préparer la découpe laser',
    body: ['Clique sur l’onglet **Fabrication**, en haut, puis sur **Découpe laser**. Chaque pièce est remise à plat toute seule.'],
    target: 'tab-fabrication',
    check: (s) => s.workspace === 'fabrication' && s.fabricationTab === 'laser',
  },
  {
    id: 'laser-copies',
    title: '24. Une de chaque',
    body: [
      'À gauche, mets **1** exemplaire pour chacune des **7 pièces**. Elles se rangent sur des plaques de contreplaqué 3 mm de 300 × 200 : il en faut **4**. Avec une plus grande plaque, il en faut moins.',
    ],
    check: (s) => {
      const solids = s.doc.parts.filter((p) => volume(s, p) !== null);
      return solids.length >= 7 && solids.every((p) => laserCopies(s, p) >= 1);
    },
  },
  {
    id: 'export',
    title: '25. Le fichier pour la machine',
    body: [
      'Clique sur **SVG**, en haut : le fichier des plaques s’enregistre. C’est lui que l’adulte ouvrira dans le logiciel de la découpeuse laser.',
      'Enregistre aussi ton projet : **Ctrl+S**.',
    ],
    target: 'fab-export-svg',
    check: (s) => s.project.savedRevision === s.revision && s.project.savedAt !== null,
  },
  {
    id: 'end',
    title: 'Le montage',
    body: [
      'Ponce les bords. **1.** Glisse le **plancher** et les deux **côtés** dans la **façade** posée à plat, puis pose le **dos** par-dessus. **2.** Pose le **toit fixe** sur ses tenons. **3.** Pose le **toit qui s’ouvre** : ses tenons du faîte glissent dans les encoches du toit fixe.',
      'Pour l’ouvrir, soulève-le tout droit ; un **élastique** le garde fermé contre le vent. Les pièces sont ajustées : si c’est trop serré, ponce un peu les tenons ; si ça bouge, une goutte de colle (sauf sur le toit qui s’ouvre). Accroche la cabane à 2 m de haut, l’entrée à l’abri du vent.',
    ],
  },
];
