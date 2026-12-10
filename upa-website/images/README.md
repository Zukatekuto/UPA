# UPA pictures

| File | Where it shows |
| --- | --- |
| `hero.jpg` | Big background at the top of the home page |
| `owners.jpg` | Picture in the "For owners" sections |
| `listings/1-1.jpg` … | Photos of each listing (`<listing>-<photo number>.jpg`) |
| `photos.js` | The list of photos the site uses, with a caption for each |

Listings 1 to 23 are in `js/data.js`; the number before the dash is the listing id.
Photo 1 of each listing is the main photo shown on its card.

To add or change a photo:
1. Put the file in `images/listings/`, named like `5-3.jpg`.
2. Add it to that listing in `photos.js`, e.g.
   `{src:"images/listings/5-3.jpg",cap:"Beach view"}`.

To change the picture in the owner sections, replace `images/owners.jpg`.

A listing with no photos listed shows the drawn illustration instead.
Keep files under about 300 KB (about 1400 px wide) so pages load fast on
mobile data. Listings that landlords add on the site use the photos they
upload in the listing form.
- `models/room.glb`, `models/studio.glb`, `models/apt2br.glb`: the furnished 3D interiors for the walk-inside tours of listings 1, 9 and 8. They are built by `tools/3d` (see `tools/3d/README.md`); do not edit them by hand.
