/**
 * Ahmad Nur Hidayat — Personal Portfolio
 * Main Application JavaScript
 */

import { initSmoothScroll } from './modules/smooth-scroll';
import { initScrollReveal } from './modules/scroll-reveal';

function initPortfolio() {
    initSmoothScroll();
    initScrollReveal();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortfolio);
} else {
    initPortfolio();
}
