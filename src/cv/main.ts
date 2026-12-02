import '../styles/tokens.css';
import './cv.css';

/* Page entièrement statique : l'allumage du tube est en CSS pur (désactivé en reduced-motion). */

// « Imprimer / PDF » : seulement avec JS (sans lui, le bouton reste masqué).
const printBtn = document.querySelector<HTMLButtonElement>('[data-print]');
if (printBtn) {
  printBtn.hidden = false;
  printBtn.addEventListener('click', () => window.print());
}
