/* ==========================================================
   Claimed - js/staff-common.js
   Shared code for every page in the staff/ folder.
   Loaded BEFORE the page's own script, e.g.
       <script src="../js/staff-common.js"></script>
       <script src="../js/staff-dashboard.js"></script>

   startStaffPage():
   1. Checks who is logged in (GET /api/auth/me).
      Not logged in -> back to the login page. Staff AND admins are allowed.
   2. Puts the email in the bottom of the sidebar.
      Admins also get "Venue admin" and a link back to their dashboard.
   3. Gets the venue (GET /api/venues/:id) and puts its name in the sidebar.
   4. Gives { account, venue } back to the page's script.

   It also has small helpers that turn an item's answers into nice text
   (getName, getAnswer, categoryLabel, formatDate...), and handles "Log out".

   Found items and lost reports use the same field names
   (see backend/database/schema/), so these helpers work on both.
   ========================================================== */

async function startStaffPage() {
    // 1. Who is logged in?
    let account;
    try {
        const response = await fetch("/api/auth/me");

        if (response.status === 401) {
            window.location.href = "../staff-login.html";
            return null;
        }

        const result = await response.json();
        account = result.account;
    } catch (error) {
        // Server not running. Carry on so the page still shows.
        return { account: null, venue: null };
    }

    // 2. Email and first letter in the sidebar
    document.getElementById("user-email").textContent = account.email;
    document.getElementById("user-initials").textContent = account.email[0].toUpperCase();

    if (account.role === "admin") {
        document.getElementById("user-role").textContent = "Venue admin";
        document.getElementById("admin-link").hidden = false;
    }

    // 3. The venue (GET /api/venue is admin-only, so we use the public lookup instead)
    let venue = null;
    try {
        const response = await fetch("/api/venues/" + account.venueId);
        if (response.ok) {
            venue = await response.json();
            document.getElementById("venue-name").textContent = venue.name;
            document.getElementById("venue-initial").textContent = venue.name[0].toUpperCase();
        }
    } catch (error) {
        // Keep "Your venue"
    }

    // 4. Give them to the page's script
    return { account, venue };
}

// "Log out" in the sidebar
document.getElementById("logout-button").addEventListener("click", async () => {
    try {
        await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
        // Even if this fails, still go to the login page
    }
    window.location.href = "../staff-login.html";
});


/* ---------------- Helpers for items and reports ---------------- */

// "black" -> "Black"
function capitalise(text) {
    if (!text) return "";
    return text[0].toUpperCase() + text.slice(1);
}

// Gets one answer from an item. If the answer is "other", the real answer
// is in the "_other" field (e.g. device_brand_other), like on the report form.
function getAnswer(item, field) {
    let answer = item[field];
    if (answer === "other") {
        answer = item[field + "_other"];
    }
    return answer || "";
}

// The categories from the form, with nicer names
function categoryLabel(category) {
    const labels = {
        device: "Phone / device",
        wallet: "Wallet / purse",
        keys: "Keys",
        bag: "Bag",
        clothing: "Clothing",
        headphones: "Headphones",
        jewellery: "Jewellery",
        id: "ID / cards",
        other: "Other"
    };
    return labels[category] || capitalise(category) || "–";
}

// A short name built from the answers, e.g. "Black Apple iPhone 13".
// Falls back to the category name if there aren't enough answers.
function getName(item) {
    const category = item.category;

    // "Other" items have their own name box
    if (category === "other") {
        return capitalise(item.other_item_name) || "Other item";
    }

    // Each category's fields start with its name, e.g. device_colour, device_brand.
    // The model is left as typed (so "iPhone 13" doesn't become "IPhone 13").
    const parts = [
        capitalise(getAnswer(item, category + "_colour")),
        capitalise(getAnswer(item, category + "_brand")),
        getAnswer(item, category + "_model") || getAnswer(item, category + "_type")
    ];

    // .filter(part => part) removes the empty ones
    const name = parts.filter(part => part).join(" ");
    return name || categoryLabel(category);
}

// "matched" once the item has been matched to a lost report, otherwise "found"
function getStatus(item) {
    if (item.matched_with_document_id !== undefined && item.matched_with_document_id !== null) {
        return "matched";
    }
    return "found";
}

// The colour of each status label (the colours are in css/staff.css)
function statusColour(status) {
    if (status === "matched") return "orange";
    return "grey";
}

// A small picture for each category. Anything we don't know gets a box.
function getIcon(item) {
    const icons = {
        device: "📱",
        wallet: "👛",
        keys: "🔑",
        bag: "👜",
        clothing: "🧥",
        headphones: "🎧",
        jewellery: "💍",
        id: "💳"
    };
    return icons[item.category] || "📦";
}

// date + time -> "14 Oct, 14:30" (or just "14 Oct" if there's no time).
// Shows "–" if there's no date.
function formatDate(dateValue, time) {
    if (!dateValue) return "–";

    const date = new Date(dateValue);
    if (isNaN(date)) return "–";   // not a real date

    const day = date.toLocaleDateString("en-IE", { day: "numeric", month: "short" });
    if (time) {
        return day + ", " + time;
    }
    return day;
}
