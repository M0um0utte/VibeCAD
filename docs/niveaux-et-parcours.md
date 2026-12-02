# Niveaux et parcours

VibeCAD suit la démarche de la CAO paramétrique (FreeCAD, Onshape, SolidWorks) : plan ou face,
esquisse cotée, extrusion, poche, modification d'une étape antérieure, échange STEP et STL. Ce
document décrit ce qui adapte l'interface : niveaux, bulles d'explication, assistant facultatif
et parcours guidés.

## Niveaux de l'interface

Pour que l'écran reste simple, VibeCAD a trois niveaux (en bas à droite, « Niveau », ou dans
l'Aide). Chaque niveau montre plus d'outils ; ceux d'un niveau supérieur sont masqués, pas
grisés.

| Niveau | Outils |
| --- | --- |
| **Débutant** | Esquisse : segment, rectangle, cercle, texte, cote, coïncidence, horizontal, vertical. Extrusion, poche, formes toutes faites (boîte, cylindre, boule), mesure. Impression 3D. Parcours « plaque percée ». |
| **Intermédiaire** | En plus : l'anneau, arc (par le centre ou par 3 points), rectangle centré, polygone, oblong, couper, projeter, construction, autres contraintes ; révolution, congé, chanfrein, coque, répétition, symétrie ; vue en coupe, centre de gravité ; onglet Assemblage ; découpe laser et documents ; parcours assemblage, fabrication, cabane à oiseaux et coupe à ton nom. |
| **Expert** (par défaut) | En plus : lissage, balayage, « Garder » (intersection), découpe en deux, dépouille, extrusion jusqu'à une face, décalage de contour, ellipse et spline (esquisse), épaissir, import de fichiers STEP et STL (menu Importer de la section Pièces). |

À la **première ouverture** sur un ordinateur, une fenêtre propose de choisir le niveau (Expert
si on la ferme sans choisir). Le niveau est retenu sur l'ordinateur ; il se change aussi dans les
**Préférences** (menu Fichier), avec les bulles d'explication, le chat, le thème et l'aimantation à la grille. Pour l'imposer (formation, déploiement), un lien suffit, par
exemple `…/VibeCAD/?niveau=debutant` ou `?niveau=intermediaire`. Un projet fait à un niveau
supérieur s'ouvre toujours : ses étapes restent visibles et modifiables dans l'historique.

## Bulles d'explication

Au survol prolongé d'un outil (environ une demi-seconde), une bulle décrit l'outil et, s'il est indisponible, pourquoi. On peut les couper dans l'Aide (« Bulles
d'explication au survol des outils ») : on retrouve alors les info-bulles simples du navigateur.
Le réglage est retenu sur l'ordinateur.

## Assistant : Java

Java est un assistant facultatif, **désactivé par défaut** (ce n'est pas le logo de
l'application). On l'active dans Préférences › « Assistant » (ou dans l'Aide). Il présente alors
les étapes des parcours, illustre les bulles d'explication et signale les étapes en erreur avec un
bouton pour les corriger. Sans lui, les mêmes informations restent dans la barre d'état,
l'historique et les parcours.

## Le parcours guidé « plaque percée »

Bouton **Parcours** au bout de la barre (niveau Débutant), ou menu Fichier (logo) → Parcours guidés. Douze étapes courtes ;
chacune se valide toute seule en observant le modèle réel (« Étape validée »), et on peut
passer une étape, revenir en arrière ou quitter à tout moment. Le bouton à utiliser est mis en
évidence par un contour orange animé. Si l'assistant est activé, **Java** présente chaque étape.

![Première étape du parcours guidé « plaque percée »](images/parcours-guide.png)

En dehors du parcours, l'assistant n'apparaît que lorsqu'il a quelque chose d'utile à dire : une
étape en erreur (avec un bouton pour l'ouvrir ou la réparer), une esquisse au contour ouvert, une
pièce vide. Il ne modifie jamais la pièce lui-même. On peut le réduire d'un clic ou le masquer
(Aide → « Afficher le chat »).

| Étape | Action | Notion |
| --- | --- | --- |
| 1 | Esquisse → plan XY | un dessin se pose sur un plan |
| 2 | Rectangle depuis l'origine, tape 60, Tab, 30, Entrée | origine, cotes, saisie au clavier |
| 3 | Terminer l'esquisse | le dessin vert est entièrement contraint |
| 4 | Extrusion de 5 mm, Valider | aperçu puis validation |
| 5 | Double-clic sur le dessus de la plaque | dessiner sur une face |
| 6 | Cercle, tape 6 | diamètre |
| 7 | Cotes horizontale et verticale de 15 mm depuis l'origine | positionner par des cotes |
| 8 | Terminer l'esquisse | |
| 9 | Poche traversante, Valider | retirer de la matière |
| 10 | Double-clic sur « Esquisse 1 », cote 60 → 80 | modifier l'historique, recalcul |
| 11 | Enregistrer, exporter en STEP | enregistrement, échange |

![Étape 7 : le cercle posé sur la face, la cote horizontale en cours de saisie](images/esquisse-cote.png)

![Étape 9 : aperçu de la poche avant validation](images/apercu-poche.png)

Quand une étape ne peut plus se calculer (ici, la face qui portait une esquisse a disparu),
l'historique l'explique et propose de la réparer :

![Étape en erreur dans l'historique, avec son explication et les boutons pour la réparer](images/erreur-reference.png)

## Le parcours « cabane à oiseaux » (découpe laser)

Projet pour les enfants (niveau Intermédiaire) : une cabane en contreplaqué de 3 mm, sept pièces
qui s'emboîtent par tenons et mortaises, et un pan de toit qui se soulève pour nettoyer le nid.
La cabane se **monte au fur et à mesure** dans la vue 3D : chaque pièce se dessine à plat, comme
sur la plaque de la machine, puis **Déplacer** la tourne et la pose à sa place. La découpe laser
remet ensuite chaque pièce à plat d'elle-même. Tout se fait avec des outils simples : **Forme**
(boîtes ajoutées ou creusées à des positions données), **Répétition**, **Chanfrein** et
**Déplacer**.

| Étapes | Pièce | Notions |
| --- | --- | --- |
| 1 à 9 | Dos : planche 110 × 184, coins coupés à 54 (pentes à 45°), 6 mortaises, un tenon de toit sur chaque pente | creuser, répéter en grille ; tourner la planche de 45° pour poser un tenon sur une pente, puis la remettre droite |
| 10 à 14 | Façade (copie du dos), entrée Ø 30, mise debout, prénom gravé (facultatif) | copier une pièce, rotation de 90°, gravure |
| 15 à 17 | Côtés gauche et droit, avec leurs languettes | ajouter, mettre en place, modifier un déplacement |
| 18 | Plancher et ses languettes | |
| 19 à 22 | Toit fixe (mortaises, encoches du faîte) et toit qui s'ouvre (tenons du faîte) | pans à 45°, ajustement à 0,1 mm |
| 23 à 25 | Découpe laser, fichier SVG, enregistrement | |

Une fois montée, aucune pièce n'en traverse une autre, et chaque pan de toit bute dès qu'on le
décale de 0,2 mm (vérifié avec la recherche de collisions). Le prénom se grave une fois la façade
debout : une gravure reste dans le repère de son esquisse et ne suit pas les déplacements faits
après elle.

## Le parcours « coupe à ton nom » (impression 3D)

Projet pour les enfants (niveau Intermédiaire, car il utilise la révolution) : une petite coupe
sur un pied, posée sur un socle qui porte le prénom de l'enfant, en relief ou creusé.

| Étapes | Action | Notions |
| --- | --- | --- |
| 1 à 4 | Socle : rectangle centré 60 × 40 sur le plan XY, extrusion de 15 mm | cotes au clavier |
| 5 à 8 | Demi-silhouette de la coupe au segment sur le plan XZ, révolution de 360° autour de l'axe Z | profil, révolution |
| 9 à 12 | Esquisse sur l'avant du socle, prénom (hauteur 7), extrusion ou poche de 1 mm | texte, relief ou gravure |
| 13 à 16 | Plateau d'impression, export 3MF, enregistrement | |

La silhouette se dessine en cliquant, aidée par la grille : elle n'a pas besoin d'être exacte et
chaque enfant peut inventer la sienne ; il faut seulement qu'elle soit fermée, qu'elle commence et
finisse sur l'axe Z et que le pied touche le socle. Le profil proposé, (0 ; 15), (5 ; 15),
(5 ; 35), (25 ; 55), (20 ; 55), (5 ; 40), (0 ; 40), donne une coupe évasée à 45° qui s'imprime
sans support, socle sur le plateau.

## Points d'attention connus

- Le clic doit tomber près de l'origine ou d'un axe pour s'y accrocher : le repère « Origine »,
  « Axe X » ou « Axe Y » s'affiche quand c'est le cas, et le point y reste lié. Alt maintenu
  désactive l'accrochage.
- Le double-clic sur une cote ouvre sa modification ; un simple clic la sélectionne.
- Échap annule l'outil en cours, puis revient à la sélection ; il ne ferme pas l'esquisse (pour
  éviter de perdre un dessin par erreur).
