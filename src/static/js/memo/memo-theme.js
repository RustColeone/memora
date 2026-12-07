/**
 * memo-theme.js — memo/finance-only chrome: mobile-menu button delegation.
 * Theme toggle + hamburger open/close live in the shared memo-shell.js (loaded
 * by every page); this keeps only the pieces that assume the rich toolbar.
 */
(function () {
    'use strict';

    function closeMenu() { if (window.MemoShell) window.MemoShell.closeMenu(); }

    // Mobile-menu action buttons delegate to their desktop counterparts, then
    // close the menu. (The in-menu Day/Week/Month/Year group buttons are NOT in
    // this list, so selecting a period leaves the menu open — by design.)
    function setupMobileMenuButtons() {
        const buttonPairs = [
            ['mobileFiltersBtn', 'filtersBtn'],
            ['mobileRecycleBinBtn', 'recycleBinBtn']
        ];
        buttonPairs.forEach(([mobileId, desktopId]) => {
            const mobileBtn = document.getElementById(mobileId);
            const desktopBtn = document.getElementById(desktopId);
            if (mobileBtn && desktopBtn) {
                mobileBtn.addEventListener('click', () => { desktopBtn.click(); closeMenu(); });
            }
        });
    }

    function init() {
        setupMobileMenuButtons();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    // Back-compat: other modules call MemoTheme.closeMobileMenu() to close the menu.
    window.MemoTheme = { closeMobileMenu: closeMenu };
})();
