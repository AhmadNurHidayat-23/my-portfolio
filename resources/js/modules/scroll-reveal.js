/**
 * Direction-Aware Scroll Reveal System
 * - Scroll down: elements entering viewport animate in smoothly.
 * - Scroll up: already-seen and visible elements remain visible without fade-out.
 * - Offscreen reset: elements reset only after exiting below the viewport,
 *   so returning to Hero and scrolling down replays the reveal cleanly without flicker.
 */

const REVEAL_CLASS = 'is-revealed';
const RESETTING_CLASS = 'is-resetting';

/**
 * Resets an element to hidden state immediately without transition flicker.
 *
 * @param {HTMLElement} element
 */
function resetRevealSilently(element) {
    if (!element.classList.contains(REVEAL_CLASS)) {
        return;
    }

    element.classList.add(RESETTING_CLASS);
    element.classList.remove(REVEAL_CLASS);
    // Force style flush so the instant reset does not animate
    void element.offsetHeight;
    element.classList.remove(RESETTING_CLASS);
}

/**
 * Initializes IntersectionObserver + passive scroll-direction tracking.
 */
export function initScrollReveal() {
    const elements = Array.from(document.querySelectorAll('[data-reveal]'));
    if (elements.length === 0) {
        return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || typeof window.IntersectionObserver === 'undefined') {
        elements.forEach((el) => el.classList.add(REVEAL_CLASS));
        return;
    }

    document.documentElement.classList.add('has-scroll-reveal');

    let lastScrollY = window.scrollY;
    let scrollDirection = 'down';
    let scrollTicking = false;

    const revealVisibleAndAbove = () => {
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        elements.forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.top < viewportHeight * 0.96) {
                el.classList.add(REVEAL_CLASS);
            }
        });
    };

    const revealSkippedAbove = () => {
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        elements.forEach((el) => {
            if (el.classList.contains(REVEAL_CLASS)) {
                return;
            }
            const rect = el.getBoundingClientRect();
            if (rect.top < viewportHeight * 0.96) {
                el.classList.add(REVEAL_CLASS);
            }
        });
    };

    const resetOffscreenBelow = () => {
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        elements.forEach((el) => {
            if (!el.classList.contains(REVEAL_CLASS)) {
                return;
            }
            const rect = el.getBoundingClientRect();
            if (rect.top >= viewportHeight + 16) {
                resetRevealSilently(el);
            }
        });
    };

    const onScroll = () => {
        if (scrollTicking) {
            return;
        }

        scrollTicking = true;
        window.requestAnimationFrame(() => {
            const currentY = window.scrollY;
            if (currentY > lastScrollY + 1) {
                scrollDirection = 'down';
                revealSkippedAbove();
            } else if (currentY < lastScrollY - 1) {
                scrollDirection = 'up';
                // Ensure elements below viewport reset cleanly if user jumps/scrolls up fast
                resetOffscreenBelow();
            }
            lastScrollY = currentY;
            scrollTicking = false;
        });
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    const observer = new IntersectionObserver(
        (entries) => {
            const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

            entries.forEach((entry) => {
                const target = entry.target;

                if (entry.isIntersecting) {
                    target.classList.add(REVEAL_CLASS);
                    return;
                }

                // Only reset when scrolling up AND the element is completely below the viewport
                if (scrollDirection === 'up' && entry.boundingClientRect.top >= viewportHeight) {
                    resetRevealSilently(target);
                }
            });
        },
        {
            root: null,
            rootMargin: '0px',
            threshold: 0.04,
        }
    );

    // Reveal items already in or above viewport before observing
    revealVisibleAndAbove();
    elements.forEach((el) => observer.observe(el));
}
