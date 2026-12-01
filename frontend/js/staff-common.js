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
   4. Gets the venue's found items (GET /staff/item/get/all) and puts the number of
      items that are kept too long in the orange circle in the sidebar.
   5. Gives { account, venue, items, retentionDays } back to the page's script.
      (items is null if they couldn't be loaded.)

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
        return { account: null, venue: null, items: null, retentionDays: 90 };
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

    // How long the venue keeps unclaimed items (set by the admin in Settings). 90 if not set.
    const retentionDays = (venue && venue.retentionDays) || 90;

    // 4. The venue's found items, and the number in the sidebar's orange circle
    let items = null;
    try {
        const response = await fetch("/staff/item/get/all");
        if (response.ok) {
            const result = await response.json();
            // /staff/item/get/all sends every venue's items, so keep only the ones from our venue
            items = result.data.itemsReports.filter(item => isFromMyVenue(item, account, venue));
            updateKeptTooLongCount(items, retentionDays);
        }
    } catch (error) {
        // Leave the circle hidden
    }

    // 5. The orange circle next to "Messages" (messages not replied to yet).
    //    Not waited for, so the page doesn't load any slower because of it.
    loadMessagesCount();

    // 6. Give them to the page's script
    return { account, venue, items, retentionDays };
}

// Gets the venue's Contact Us messages and counts the ones nobody has replied to
async function loadMessagesCount() {
    try {
        const response = await fetch("/api/contact");
        if (!response.ok) return;

        const result = await response.json();
        showMessagesCount(result.messages.filter(message => !message.replied).length);
    } catch (error) {
        // Leave the circle hidden
    }
}

// Puts the number in the orange circle next to "Messages" in the sidebar (hidden when it's 0)
function showMessagesCount(count) {
    const circle = document.getElementById("messages-count");
    if (!circle) return;   // this page's sidebar doesn't have the link

    circle.textContent = count;
    circle.hidden = count === 0;
}

// Is this item (or report) from the logged-in person's venue?
// Uses venueId if it has one, otherwise the venue name.
function isFromMyVenue(item, account, venue) {
    // Server couldn't tell us the venue, so show everything rather than nothing
    if (!account || !account.venueId) return true;

    if (item.venueId) {
        return item.venueId === account.venueId;
    }
    if (venue) {
        return item.venue === venue.name;
    }
    return true;
}


/* ---------------- Kept too long ---------------- */

// An item is "kept too long" when it has 7 days or less left before the
// retention time runs out (or it has already run out).
const DAYS_BEFORE_WARNING = 7;

// How many days are left before an item's retention time runs out.
// e.g. found 85 days ago at a 90 day venue -> 5 days left.
// Goes below 0 if it's already over. Returns null if the item has no date.
function getDaysLeft(item, retentionDays) {
    const daysKept = getDaysKept(item);
    if (daysKept === null) return null;
    return retentionDays - daysKept;
}

// How many days ago the item was found. null if it has no date.
function getDaysKept(item) {
    if (!item.date) return null;

    const found = new Date(item.date);
    if (isNaN(found)) return null;   // not a real date

    const oneDay = 24 * 60 * 60 * 1000;   // a day in milliseconds
    return Math.floor((Date.now() - found) / oneDay);
}

// Returns only the items that are kept too long, the most overdue first
function getKeptTooLong(items, retentionDays) {
    return items
        // Returned items have gone back to their owner, so they're not being kept any more
        .filter(item => getStatus(item) !== "returned")
        .filter(item => {
            const daysLeft = getDaysLeft(item, retentionDays);
            return daysLeft !== null && daysLeft <= DAYS_BEFORE_WARNING;
        })
        .sort((a, b) => getDaysLeft(a, retentionDays) - getDaysLeft(b, retentionDays));
}

// Puts the number in the orange circle next to "Kept too long" in the sidebar
function updateKeptTooLongCount(items, retentionDays) {
    const circle = document.getElementById("kept-count");
    if (!circle) return;   // this page's sidebar doesn't have the link

    circle.textContent = getKeptTooLong(items, retentionDays).length;
    circle.hidden = false;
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

// Gets one answer from an item. If the answer is "Other", the real answer
// is in the "_other" field (e.g. device_brand_other), like on the report form.
// (The form sends "Other" with a capital O, so we check it in lowercase.)
function getAnswer(item, field) {
    let answer = item[field];
    if (typeof answer === "string" && answer.toLowerCase() === "other") {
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

// "returned" once the owner has collected it,
// "matched" once the item has been matched to a lost report, otherwise "found"
function getStatus(item) {
    if (item.status === "returned") {
        return "returned";
    }
    if (item.matched_with_document_id !== undefined && item.matched_with_document_id !== null) {
        return "matched";
    }
    return "found";
}

// The colour of each status label (the colours are in css/staff.css)
function statusColour(status) {
    if (status === "matched") return "orange";
    if (status === "returned") return "green";   // .status.green is in admin.css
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
