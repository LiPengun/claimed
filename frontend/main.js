/* =========================================================
   Claimed - shared behaviour, loaded on EVERY page
   1. Icons      : <i class="icon" data-icon="phone" data-size="20"> -> inline SVG
   2. Mobile menu: hamburger toggle, closes on link click / Esc / outside click
   3. Header     : adds a shadow once you scroll
   4. Popups     : About / Contact popups opened from the footer

   Load this first on every page, before any page-specific script:
     <script src="js/main.js"></script>
   ========================================================= */

(function () {
    "use strict";

    /* ---------- 1. Icons (same paths as the Figma wireframes) ---------- */
    const ICONS = {
        arrow: '<path d="m15 18-6-6 6-6"/>',
        bag: '<path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
        camera: '<path d="M4 7h4l1.5-2h5L16 7h4v12H4V7Z"/><circle cx="12" cy="13" r="3.5"/>',
        card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
        check: '<path d="m5 12 4 4L19 6"/>',
        chevron: '<path d="m9 18 6-6-6-6"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        edit: '<path d="m4 20 4.5-1 10-10-3.5-3.5-10 10L4 20Z"/><path d="m13.5 6.5 3.5 3.5"/>',
        headphones: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/>',
        id: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="10" r="2"/><path d="M5 16c1-2 5-2 6 0M14 9h4M14 13h4"/>',
        jacket: '<path d="m8 5-4 4 2 4 2-1v8h8v-8l2 1 2-4-4-4-2 2h-4L8 5Z"/>',
        jewel: '<path d="m4 9 3-4h10l3 4-8 11L4 9Z"/><path d="M4 9h16M9 5l3 15 3-15"/>',
        key: '<circle cx="8" cy="9" r="4"/><path d="m11 12 8 8M15 16l2-2M17 18l2-2"/>',
        location: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
        lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 5h4M11 19h2"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
        wallet: '<path d="M4 6h14a2 2 0 0 1 2 2v11H4V6Z"/><path d="M4 6V5a2 2 0 0 1 2-2h10v3M15 11h5v5h-5a2.5 2.5 0 0 1 0-5Z"/>'
    };

    // Builds a full <svg> tag for an icon name at a given size
    function svg(name, size) {
        return '<svg aria-hidden="true" width="' + size + '" height="' + size +
            '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"' +
            ' stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || "") + "</svg>";
    }

    // Fills every <i class="icon" data-icon="..."> placeholder with its SVG
    function renderIcons(root) {
        (root || document).querySelectorAll("i.icon[data-icon]").forEach(function (el) {
            el.innerHTML = svg(el.dataset.icon, el.dataset.size || 20);
        });
    }
    renderIcons();

    // Share the icon helpers so page scripts (home.js, report.js...) can use them
    window.Claimed = { svg: svg, renderIcons: renderIcons };

    /* ---------- 2. Mobile menu ---------- */
    const toggle = document.getElementById("menuToggle");
    const nav = document.getElementById("siteNav");

    if (toggle && nav) {
        function setMenu(open) {
            nav.classList.toggle("open", open);
            toggle.setAttribute("aria-expanded", String(open));
            toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        }

        toggle.addEventListener("click", function () {
            setMenu(!nav.classList.contains("open"));
        });
        nav.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () { setMenu(false); });
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && nav.classList.contains("open")) {
                setMenu(false);
                toggle.focus();
            }
        });
        document.addEventListener("click", function (e) {
            if (nav.classList.contains("open") && !nav.contains(e.target) && !toggle.contains(e.target)) {
                setMenu(false);
            }
        });
        window.matchMedia("(min-width: 761px)").addEventListener("change", function (mq) {
            if (mq.matches) setMenu(false);
        });
    }

    /* ---------- 3. Header shadow on scroll ---------- */
    const header = document.getElementById("siteHeader");
    if (header) {
        function onScroll() { header.classList.toggle("scrolled", window.scrollY > 4); }
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }

    /* ---------- 4. Popups (About / Contact) ----------
       Any button with data-modal="someId" opens <dialog id="someId">.
       Closes with the X button, the Esc key, or by clicking outside it. */
    document.querySelectorAll("[data-modal]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const modal = document.getElementById(btn.dataset.modal);
            if (modal) modal.showModal();
        });
    });
    document.querySelectorAll("dialog.modal").forEach(function (modal) {
        modal.querySelectorAll("[data-close]").forEach(function (x) {
            x.addEventListener("click", function () { modal.close(); });
        });
        // Clicking the dark backdrop (outside the box) closes it
        modal.addEventListener("click", function (e) {
            if (e.target === modal) modal.close();
        });
    });

    // Contact form: no backend yet, so just show the thank-you message
    const contactForm = document.getElementById("contactForm");
    if (contactForm) {
        contactForm.addEventListener("submit", function (e) {
            e.preventDefault();
            contactForm.hidden = true;
            document.getElementById("contactSuccess").hidden = false;
        });
    }
})();