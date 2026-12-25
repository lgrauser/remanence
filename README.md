# Rémanence

Démo d'horreur psychologique en 3D à la troisième personne, jouable dans le navigateur, sur ordinateur ou téléphone.

**Jouer : https://lgrauser.github.io/remanence/**

Le jeu contient des images de noyade et de deuil. À jouer au casque.

## Commandes

| Action | Touche |
|---|---|
| Marcher, courir | ZQSD ou flèches, Maj |
| Agir | E |
| Frapper ou tirer, viser | Clic gauche ou Espace, clic droit ou C |
| Lampe, recharger, se soigner | F, R, H |
| Sac, carte, réécouter le message | I, M, T |

## Technique

- `game.js` : le jeu (zones, ennemis, énigmes, son synthétisé)
- `gfx.js` : le rendu (HDR, occlusion ambiante, brume volumétrique, étalonnage)
- `assets.js` et `char.js` : matériaux, objets et personnages
- `lib/` : [Three.js](https://threejs.org) r170 (licence MIT)

Aucune étape de compilation. Pour essayer en local, il faut un petit serveur, par exemple `python3 -m http.server`.

## Crédits

- Objets et matériaux : [Poly Haven](https://polyhaven.com), CC0
- Corps, vêtements et cheveux : [MakeHuman](http://www.makehumancommunity.org), CC0, retravaillés pour les monstres

Histoire, personnages et monstres originaux.
