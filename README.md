# abdulwahab-12.github.io

Personal website of Abdulwahab Hussein. Plain HTML, CSS and JavaScript, with no build step and no libraries.

## Putting it online

1. On GitHub, create a public repository named exactly `Abdulwahab-12.github.io`.
2. Upload everything in this folder to it, so that `index.html` is at the top level, and commit to `main`.
3. In the repository, open Settings, then Pages. Source should be "Deploy from a branch", with branch `main` and folder `/ (root)`.

A minute or two later the site is at https://abdulwahab-12.github.io.

With git instead of the upload page:

```
git init -b main
git add .
git commit -m "Personal website"
git remote add origin git@github.com:Abdulwahab-12/Abdulwahab-12.github.io.git
git push -u origin main
```

## Changing it

| To change | Edit |
|---|---|
| Any text, a new paper, the timeline | `index.html` |
| Colours, sizes, spacing | `style.css` (colours are at the top) |
| Molecules in the first section | `data/molecules.js` |
| Numbers behind the graphics card chooser | `data/quant.js` |
| KRAS curves | `data/kras.js` |

The list under "On GitHub" updates itself from the GitHub API. A new public repository appears with its GitHub description, so give each one a description. Forks are left out. The three projects already in `index.html` keep the text written there.

In the timeline, `--a` and `--b` are the start and end of each bar in decimal years (2026.5 is July 2026).

## Where the numbers come from

- `data/molecules.js`: RDKit 3D structures (ETKDGv3, then MMFF) with the 11 atomic properties used by ChiralDescriptorCalculator. `js/mirror.js` computes the 165 descriptors the same way as `Chiral3DEngine` in that app.
- `data/quant.js`: https://doi.org/10.3390/informatics13120217 and `results/tables` in retro-quantbench.
- `data/kras.js`: `05_analysis` in pockets_kras_assessment.

Fonts: Mona Sans and STIX Two Text, both under the SIL Open Font License (`fonts/`). The Arabic name in `name-thuluth.svg` is drawn in Thuluth with AMoshref-Thulth by Ali Moshref, also under that licence.
