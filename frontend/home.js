/* =========================================================
   Claimed - home page only
   Smart matching demo: cycles example matches in the card.
   Placeholder data only, purely to show off the idea on the landing page.
   Backend does not need to wire this up.

   Needs main.js loaded first (uses Claimed.svg for the icons):
     <script src="js/main.js"></script>
     <script src="js/home.js"></script>
   ========================================================= */

(function () {
    "use strict";

    const svg = window.Claimed.svg;

    const examples = [
        {
            icon: "phone", score: "92% match",
            lost: ["Black iPhone 14", "Gate B · Sat 14 Oct"],
            found: ["Black smartphone", "Gate B · Sat 14 Oct, 14:30"],
            details: ["Brand", "Colour", "Location", "Time"]
        },
        {
            icon: "key", score: "88% match",
            lost: ["3 keys, blue fabric tag", "Car park · Fri 13 Oct"],
            found: ["Keys on blue keyring", "East car park · Fri 13 Oct, 20:45"],
            details: ["Keyring", "Count", "Location"]
        },
        {
            icon: "wallet", score: "81% match",
            lost: ["Brown leather wallet", "Section 112 · Sat 14 Oct"],
            found: ["Brown wallet", "Section 112 · Sat 14 Oct, 12:10"],
            details: ["Colour", "Material", "Location", "Time"]
        }
    ];

    const visual = document.getElementById("matchVisual");
    const items = document.getElementById("visualItems");
    const score = document.getElementById("matchScore");
    const details = document.getElementById("matchedDetails");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!visual || reduceMotion) return;

    let index = 0;
    let paused = false;

    // Fade out, swap in the next example, fade back in
    function show(ex) {
        items.classList.add("fading");
        setTimeout(function () {
            items.querySelectorAll('[data-role="icon"]').forEach(function (el) {
                el.innerHTML = svg(ex.icon, 28);
            });
            items.querySelector('[data-role="lost-name"]').textContent = ex.lost[0];
            items.querySelector('[data-role="lost-meta"]').textContent = ex.lost[1];
            items.querySelector('[data-role="found-name"]').textContent = ex.found[0];
            items.querySelector('[data-role="found-meta"]').textContent = ex.found[1];
            score.textContent = ex.score;
            details.innerHTML = ex.details.map(function (d) {
                return "<span>" + svg("check", 13) + d + "</span>";
            }).join("");
            items.classList.remove("fading");
        }, 300);
    }

    // Pause while the user hovers the card
    visual.addEventListener("mouseenter", function () { paused = true; });
    visual.addEventListener("mouseleave", function () { paused = false; });

    // Next example every 4 seconds (skips if paused or tab hidden)
    setInterval(function () {
        // Skip if hovered, tab hidden, or card hidden (mobile)
        if (paused || document.hidden || visual.offsetParent === null) return;
        index = (index + 1) % examples.length;
        show(examples[index]);
    }, 4000);
})();