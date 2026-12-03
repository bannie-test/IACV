# IACV: personal CV editor (React)

An editable CV that lives in the browser. Click any text to edit it, then print it or save it as a PDF.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # deployed to GitHub Pages by .github/workflows/deploy.yml on push to main
```

## Features
- **Inline editing** of every field, with add, delete and duplicate buttons on hover and **⋮⋮ drag handles** to reorder contacts, skill groups, skills (also between groups), jobs, projects, responsibilities and education.
- **VI / EN**: two separate CVs, one per language. Seeded from `src/data/cvDataVi.js` and `cvDataEn.js` (your own CV).
- **Templates**: Classic (the original layout), Modern (coloured sidebar), Minimal (serif), Compact (dense one-pager). Pick an accent colour and turn the profile photo on or off.
- **Import from PDF** (📄 Import PDF): drops another CV's content into the current template.
  - *Offline parser*: runs entirely in the browser with PDF.js. Best on text-based, single-column CVs.
  - *Claude AI*: much more accurate, works with any layout or a scanned PDF, and can fill **both VI and EN** (it translates). Add your Anthropic API key under ⋯ → Settings. The key is kept in this browser's localStorage only.
- **Autosave** to localStorage. **Undo** reverses an import or reset. ⋯ menu: export/restore a JSON backup, blank template, reset to your original CV, copy content from the other language.
- **Print / PDF**: editing controls and empty fields are hidden when printing.
