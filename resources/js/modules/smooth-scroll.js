/**
 * Smooth Anchor & Back-to-Top Scrolling
 * Respects native wheel/trackpad/touch inertia and cancels immediately on user input.
 */

const SCROLL_DURATION_MS = 580;

/**
 * Ease-out cubic curve for crisp, natural deceleration.
 *
 * @param {number} progress
 * @returns {number}
 */
function easeOutCubic(progress) {
    return 1 - Math.pow(1 - progress, 3);
}

/**
 * Smoothly scrolls window to target Y position, cancelling immediately
 * if the user scrolls via wheel, touch, or keyboard.
 *
 * @param {number} targetY
 * @param {string|null} hash
 */
function animateScrollTo(targetY, hash = null) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clampedTarget = Math.max(
        0,
        Math.min(targetY, document.documentElement.scrollHeight - window.innerHeight)
    );

    if (prefersReducedMotion || Math.abs(clampedTarget - window.scrollY) < 2) {
        window.scrollTo({ top: clampedTarget, left: 0, behavior: 'instant' });
        updateHistoryHash(hash);
        return;
    }

    const startY = window.scrollY;
    const distance = clampedTarget - startY;
    let startTime = null;
    let rafId = null;

    const cancelAnimation = () => {
        if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
        cleanupListeners();
    };

    const onKeyDown = (event) => {
        if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Space'].includes(event.code)) {
            cancelAnimation();
        }
    };

    const cleanupListeners = () => {
        window.removeEventListener('wheel', cancelAnimation);
        window.removeEventListener('touchstart', cancelAnimation);
        window.removeEventListener('keydown', onKeyDown);
    };

    window.addEventListener('wheel', cancelAnimation, { passive: true, once: true });
    window.addEventListener('touchstart', cancelAnimation, { passive: true, once: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });

    const step = (timestamp) => {
        if (startTime === null) {
            startTime = timestamp;
        }

        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / SCROLL_DURATION_MS, 1);
        const eased = easeOutCubic(progress);

        window.scrollTo({ top: startY + distance * eased, left: 0, behavior: 'instant' });

        if (progress < 1) {
            rafId = window.requestAnimationFrame(step);
        } else {
            rafId = null;
            cleanupListeners();
            updateHistoryHash(hash);
        }
    };

    rafId = window.requestAnimationFrame(step);
}

/**
 * Updates browser URL hash cleanly without triggering a native jump.
 *
 * @param {string|null} hash
 */
function updateHistoryHash(hash) {
    if (!window.history || !window.history.replaceState) {
        return;
    }

    if (!hash || hash === '#hero') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } else {
        window.history.replaceState(null, '', hash);
    }
}

/**
 * Initializes smooth anchor navigation across the page.
 */
export function initSmoothScroll() {
    const anchorLinks = document.querySelectorAll('a[href^="#"]');

    anchorLinks.forEach((link) => {
        link.addEventListener('click', (event) => {
            const href = link.getAttribute('href');
            if (!href || href === '#') {
                return;
            }

            if (href === '#hero' || link.classList.contains('contact-back-to-top')) {
                event.preventDefault();
                animateScrollTo(0, '#hero');
                return;
            }

            const targetEl = document.querySelector(href);
            if (!targetEl) {
                return;
            }

            event.preventDefault();
            const targetTop = targetEl.getBoundingClientRect().top + window.scrollY;
            animateScrollTo(targetTop, href);
        });
    });
}
