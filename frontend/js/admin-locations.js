/* ==========================================================
   Claimed - js/admin-locations.js
   Loaded at the bottom of admin/locations.html, after js/admin-common.js.

   The venue's locations are just a list of names, e.g.
       ["Main entrance", "Gate B", "Toilets"]
   It comes with the venue from GET /api/venue (venue.locations).

   Every change (add, rename, delete) changes our copy of the list,
   then sends the WHOLE list back: PATCH /api/venue { locations: [...] }
   ========================================================== */

// Our copy of the venue's locations
let locations = [];

// The venue's type (e.g. "Stadium"), used to pick suggestions
let venueType = "";

const list = document.getElementById("location-list");
const message = document.getElementById("location-message");

// Common places for each type of venue (the same types as the register page).
// Anything we don't recognise gets the "other" list.
const SUGGESTIONS = {
    stadium: ["Main entrance", "Turnstiles", "Stands / seating", "Concourse", "Food and drink stalls", "Toilets", "Car park", "First aid room"],
    gym: ["Reception", "Changing rooms", "Lockers", "Weights area", "Cardio area", "Studio / classes", "Pool", "Car park"],
    campus: ["Library", "Lecture halls", "Canteen", "Student centre", "Sports centre", "Bus stop", "Car park", "Student accommodation"],
    "shopping centre": ["Main entrance", "Food court", "Toilets", "Lifts / escalators", "Customer service desk", "Cinema", "Play area", "Car park"],
    hotel: ["Reception", "Lobby", "Restaurant", "Bar", "Guest rooms", "Gym / spa", "Pool", "Car park"],
    other: ["Main entrance", "Reception", "Toilets", "Cafe", "Car park", "Outdoor area"]
};

// Start the page: check the login and fill the sidebar (admin-common.js).
// It gives us back the venue, which has the locations in it.
startAdminPage().then((venue) => {
    if (!venue) {
        list.innerHTML = '<li class="muted">Couldn\'t load your locations. Make sure the server is running.</li>';
        return;
    }

    locations = venue.locations || [];
    venueType = (venue.type || "").toLowerCase();
    showLocations();
});

// Builds the list of locations and the suggestion buttons
function showLocations() {
    document.getElementById("location-count").textContent = "(" + locations.length + ")";
    list.innerHTML = "";

    if (locations.length === 0) {
        list.innerHTML = '<li class="muted">No locations yet. Add one above or pick from the suggestions below.</li>';
    }

    // One row per location: the name, then Rename and Delete buttons
    locations.forEach((place, index) => {
        const row = document.createElement("li");
        row.innerHTML =
            '<span class="location-name"></span>' +
            '<button type="button" class="text-button rename-button">Rename</button>' +
            '<button type="button" class="text-button remove-button">Delete</button>';

        // textContent so whatever was typed is shown as plain text
        row.querySelector(".location-name").textContent = place;
        row.querySelector(".rename-button").addEventListener("click", () => startRename(row, index));
        row.querySelector(".remove-button").addEventListener("click", () => deleteLocation(index));

        list.appendChild(row);
    });

    showSuggestions();
}

// Shows a button for each suggestion the venue doesn't already have
function showSuggestions() {
    // Find the suggestion list for this venue type, e.g. "stadium"
    let type = "other";
    for (const name of Object.keys(SUGGESTIONS)) {
        if (venueType.includes(name)) {
            type = name;
        }
    }

    document.getElementById("suggestions-title").textContent =
        type === "other" ? "Suggestions" : "Suggestions for a " + type;

    // Leave out ones already added (ignoring capital letters)
    const lowerCase = locations.map(place => place.toLowerCase());
    const left = SUGGESTIONS[type].filter(place => !lowerCase.includes(place.toLowerCase()));

    // Hide the whole card if every suggestion has been added
    document.getElementById("suggestions-panel").hidden = left.length === 0;

    const box = document.getElementById("suggestions");
    box.innerHTML = "";

    for (const place of left) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "suggestion";
        button.textContent = "+ " + place;
        button.addEventListener("click", () => addLocation(place));
        box.appendChild(button);
    }
}

// "Add" button next to the text box
document.getElementById("add-location-form").addEventListener("submit", (event) => {
    event.preventDefault();   // stop the page reloading

    const input = document.getElementById("new-location");
    addLocation(input.value);
    input.value = "";
});

// Adds a location to the list and saves it
function addLocation(name) {
    name = name.trim();
    if (name === "") {
        return;
    }

    // Don't allow the same place twice (ignoring capital letters)
    const alreadyThere = locations.some(place => place.toLowerCase() === name.toLowerCase());
    if (alreadyThere) {
        showMessage(message, '"' + name + '" is already on your list.', true);
        return;
    }

    saveLocations([...locations, name], '"' + name + '" added.');
}

// Swaps a row's name for a text box with Save and Cancel
function startRename(row, index) {
    row.innerHTML =
        '<input type="text" class="rename-input" maxlength="60">' +
        '<button type="button" class="text-button save-button">Save</button>' +
        '<button type="button" class="text-button cancel-button">Cancel</button>';

    const input = row.querySelector(".rename-input");
    input.value = locations[index];
    input.focus();

    const save = () => {
        const newName = input.value.trim();
        if (newName === "" || newName === locations[index]) {
            showLocations();   // nothing changed, just put the row back
            return;
        }

        const copy = [...locations];
        copy[index] = newName;
        saveLocations(copy, 'Renamed to "' + newName + '".');
    };

    row.querySelector(".save-button").addEventListener("click", save);
    row.querySelector(".cancel-button").addEventListener("click", showLocations);

    // Enter saves, Escape cancels
    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") save();
        if (event.key === "Escape") showLocations();
    });
}

// Removes a location after checking with the admin first
function deleteLocation(index) {
    const name = locations[index];

    // confirm() shows a pop-up with OK and Cancel. Cancel = stop here.
    if (!confirm('Delete "' + name + '"?')) {
        return;
    }

    // .filter() keeps every location except the one at this position
    const copy = locations.filter((place, i) => i !== index);
    saveLocations(copy, '"' + name + '" deleted.');
}

// Sends the whole updated list to the backend, then redraws the page
async function saveLocations(newList, successText) {
    try {
        const response = await fetch("/api/venue", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ locations: newList })
        });
        const result = await response.json();

        if (!response.ok) {
            showMessage(message, result.message || "Couldn't save your locations. Please try again.", true);
            return;
        }

        // Use the list the backend saved (it tidies up spaces and duplicates)
        locations = result.venue.locations;
        showMessage(message, successText, false);
        showLocations();
    } catch (error) {
        showMessage(message, "Can't reach the server. Make sure it's running.", true);
    }
}
