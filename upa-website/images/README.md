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
- `models.js`: three small 3D room models (GLB, base64) generated for the 3D tours of listings 1, 8 and 9.
