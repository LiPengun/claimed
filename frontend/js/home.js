/* ==========================================================
   Claimed - js/home.js  (HOME PAGE)
   Loaded at the bottom of home.html.

   CONTACT FORM: when the form is sent, stop the page reloading,
   hide the form, and show the thank-you message instead.
   BACKEND TODO: this doesn't send anywhere yet. When there's a
   route for it (e.g. POST /api/contact), send it from here.
   ========================================================== */

// Find the form and the thank-you message on the page
const contactForm = document.getElementById("contactForm");
const contactThanks = document.getElementById("contactThanks");

// Runs when someone clicks "Send message" (only if every box is filled in)
contactForm.addEventListener("submit", function (event) {
    // Stop the browser's normal behaviour, which would reload the page
    event.preventDefault();

    // Swap the form for the thank-you message
    contactForm.hidden = true;
    contactThanks.hidden = false;
});
