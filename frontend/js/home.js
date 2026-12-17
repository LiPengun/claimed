
/*
    Claimed - js/home.js (HOME PAGE)

    This file handles the Contact Us form on the home page.
    When someone sends a message, it gets sent to the backend
    and saved in MongoDB. The venue they pick decides which venue's
    staff see it (on staff/messages.html).
*/

// Find the contact form and thank-you message on the page.
const contactForm = document.getElementById("contactForm");
const contactThanks = document.getElementById("contactThanks");
const contactVenue = document.getElementById("contactVenue");

// Fill the venue dropdown as soon as the page loads.
loadContactVenues();

// Gets the registered venues from the backend and adds one option for each.
async function loadContactVenues() {
    try {
        const response = await fetch("/api/venues");
        if (!response.ok) {
            throw new Error("Could not load venues");
        }

        const data = await response.json();

        contactVenue.innerHTML = '<option value="">Choose a venue</option>';

        for (const venue of data.venues) {
            const option = document.createElement("option");
            option.value = venue.id;          // the backend needs the id
            option.textContent = venue.name;  // the person sees the name
            contactVenue.appendChild(option);
        }
    } catch (error) {
        contactVenue.innerHTML = '<option value="">Could not load venues</option>';
    }
}

// Runs when someone clicks the Send message button.
contactForm.addEventListener("submit", async function (event) {

    // Stop the page from reloading when the form is submitted.
    event.preventDefault();

    // Get the details that the user entered in the form.
    const formData = new FormData(contactForm);

    const name = formData.get("name");
    const email = formData.get("email");
    const message = formData.get("message");
    const venueId = formData.get("venueId");

    // Get the Send message button.
    const sendButton = contactForm.querySelector('button[type="submit"]');

    // Disable the button while the message is being sent.
    // This stops the user from sending the same message multiple times.
    sendButton.disabled = true;
    sendButton.textContent = "Sending...";

    try {
        // Send the contact details to our backend.
        const response = await fetch("/api/contact", {
            method: "POST",

            // Tell the backend that we are sending JSON data.
            headers: {
                "Content-Type": "application/json"
            },

            // Convert the form details into JSON.
            body: JSON.stringify({
                name: name,
                email: email,
                message: message,
                venueId: venueId
            })
        });

        // Check if the backend received and saved the message.
        if (!response.ok) {
            // Use the backend's own reason (e.g. "Please choose a venue.") if it sent one,
            // so we know whether it was a validation problem or a server/database error.
            let reason = "Could not send your message. Please try again.";
            try {
                const data = await response.json();
                if (data && data.message) {
                    reason = data.message;
                }
            } catch (parseError) {
                // The response wasn't JSON (e.g. a hosting error page), keep the default text.
            }
            throw new Error(reason + " (error " + response.status + ")");
        }

        // Hide the form and show the thank-you message.
        // This only happens if the backend saved the message.
        contactForm.hidden = true;
        contactThanks.hidden = false;

    } catch (error) {

        // Show an error if the message could not be sent.
        console.error("Contact form error:", error);
        alert(error.message || "Could not send your message. Please try again.");

    } finally {

        // Change the button back to normal.
        sendButton.disabled = false;
        sendButton.textContent = "Send message";
    }
});


/* ==========================================================
   DEMO MATCH CARD: swaps the example in the hero card every
   few seconds so people see it works for all sorts of items.
   It's all made-up data, nothing comes from the database.
   ========================================================== */

// The little drawings used in the card (same style as the other icons)
const demoIcons = {
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><path d="M16 14h2"/>',
    keys: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9"/><path d="M17 6l3 3"/><path d="M15 8l2 2"/>',
    bag: '<path d="M6 8h12l1 13H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1"/><rect x="17" y="14" width="4" height="6" rx="1"/>',
    jacket: '<path d="M8 3l4 3 4-3 4 4-2 4v10H6V11L4 7l4-4z"/><path d="M12 6v15"/>'
};

// The examples the card cycles through, in order
const demoExamples = [
    {
        icon: "phone", score: "92% match",
        lostName: "Black iPhone 14", lostMeta: "Gate B · Sat 14 Oct",
        foundName: "Black smartphone", foundMeta: "Gate B · Sat 14 Oct, 14:30",
        tags: ["Brand", "Colour", "Location", "Time"]
    },
    {
        icon: "wallet", score: "88% match",
        lostName: "Brown leather wallet", lostMeta: "Food court · Fri 20 Oct",
        foundName: "Brown wallet", foundMeta: "Food court · Fri 20 Oct, 19:10",
        tags: ["Colour", "Material", "Location"]
    },
    {
        icon: "keys", score: "95% match",
        lostName: "Car keys, red keyring", lostMeta: "Car park 2 · Sun 22 Oct",
        foundName: "Keys with red fob", foundMeta: "Car park 2 · Sun 22 Oct, 11:45",
        tags: ["Colour", "Location", "Time"]
    },
    {
        icon: "bag", score: "84% match",
        lostName: "Grey North Face backpack", lostMeta: "Row K · Sat 28 Oct",
        foundName: "Grey backpack", foundMeta: "Lost property desk · Sat 28 Oct, 22:05",
        tags: ["Brand", "Colour", "Time"]
    },
    {
        icon: "headphones", score: "90% match",
        lostName: "White AirPods Pro", lostMeta: "Bar area · Thu 2 Nov",
        foundName: "White earbuds case", foundMeta: "Bar area · Thu 2 Nov, 21:30",
        tags: ["Brand", "Colour", "Location", "Time"]
    },
    {
        icon: "jacket", score: "86% match",
        lostName: "Navy rain jacket, size M", lostMeta: "Stand C · Sun 5 Nov",
        foundName: "Navy jacket", foundMeta: "Stand C · Sun 5 Nov, 17:20",
        tags: ["Colour", "Size", "Location"]
    }
];

const demoCard = document.getElementById("demoCard");

// Puts one example into the card
function showDemoExample(example) {
    const svg = '<svg class="icon" width="26" height="26" viewBox="0 0 24 24">' + demoIcons[example.icon] + "</svg>";
    document.getElementById("demoLostIcon").innerHTML = svg;
    document.getElementById("demoFoundIcon").innerHTML = svg;

    document.getElementById("demoScore").textContent = example.score;
    document.getElementById("demoLostName").textContent = example.lostName;
    document.getElementById("demoLostMeta").textContent = example.lostMeta;
    document.getElementById("demoFoundName").textContent = example.foundName;
    document.getElementById("demoFoundMeta").textContent = example.foundMeta;

    // Rebuild the little orange tags
    const tagsBox = document.getElementById("demoTags");
    tagsBox.innerHTML = "";
    example.tags.forEach(function (tag) {
        const span = document.createElement("span");
        span.textContent = tag;
        tagsBox.appendChild(span);
    });
}

// Only run if the card is on the page, and skip the animation for people
// who have "reduce motion" turned on in their settings
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (demoCard && !reduceMotion) {
    let demoIndex = 0;   // the iPhone is already showing, so start from there

    setInterval(function () {
        demoIndex = (demoIndex + 1) % demoExamples.length;   // next one, back to the start after the last

        demoCard.classList.add("swapping");                  // fade out
        setTimeout(function () {
            showDemoExample(demoExamples[demoIndex]);         // swap while it's invisible
            demoCard.classList.remove("swapping");            // fade back in
        }, 350);                                              // matches the 0.35s in css/home.css
    }, 4000);                                                 // a new item every 4 seconds
}
