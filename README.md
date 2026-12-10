# Portfolio

A mobile-first personal portfolio page, built for sharing from a QR/NFC card.

Plain HTML, CSS and JavaScript, so there is no build step.

- `index.html` holds the content.
- `styles.css` holds the design. It has two themes (Monochrome and Ink & Paper), each with light and dark mode.
- `script.js` handles theme settings, Save contact (vCard), Share, Show more and the resume viewer.

## Resume

Add your resume as `docs/resume.pdf`. The **Resume** button opens it, with a download button inside.
Until the file exists, the button shows "not uploaded yet".

## Run locally

```
python -m http.server 5195
```

Then open http://localhost:5195.
