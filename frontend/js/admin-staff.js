/* ==========================================================
   Claimed - js/admin-staff.js
   Loaded at the bottom of admin/staff.html, after js/admin-common.js.

   1. Shows every staff member at the venue (GET /api/staff).
   2. "Add staff" creates a new login (POST /api/staff).
   3. "Remove" deletes a staff login for good (DELETE /api/staff/<id>).
   ========================================================== */

const staffList = document.getElementById("staff-list");
const staffMessage = document.getElementById("staff-message");
const addForm = document.getElementById("add-staff-form");
const addMessage = document.getElementById("add-staff-message");

// Start the page: check the login and fill the sidebar (admin-common.js), then load the staff
startAdminPage().then(loadStaff);

// Gets the staff from the backend and shows one row for each person
async function loadStaff() {
    try {
        const response = await fetch("/api/staff");
        if (!response.ok) {
            throw new Error("Could not load staff");
        }

        const result = await response.json();
        showStaff(result.staff);
    } catch (error) {
        staffList.innerHTML = '<li class="muted">Couldn\'t load staff. Make sure the server is running.</li>';
    }
}

// Builds the list of staff rows
function showStaff(staff) {
    document.getElementById("staff-count").textContent = "(" + staff.length + ")";
    staffList.innerHTML = "";   // clear the old list

    if (staff.length === 0) {
        staffList.innerHTML = '<li class="muted">No staff yet. Add your first staff member above.</li>';
        return;
    }

    for (const person of staff) {
        const row = document.createElement("li");
        row.innerHTML =
            '<span class="avatar"></span>' +
            '<span class="staff-email"></span>' +
            '<span class="status"></span>' +
            '<button type="button" class="remove-button">Remove</button>';

        // textContent (not innerHTML) so odd characters in an email are shown safely
        row.querySelector(".avatar").textContent = person.email[0].toUpperCase();
        row.querySelector(".staff-email").textContent = person.email;

        const status = row.querySelector(".status");
        status.textContent = person.active ? "Active" : "Deactivated";
        status.classList.add(person.active ? "green" : "grey");

        // Clicking Remove deletes this person
        row.querySelector(".remove-button").addEventListener("click", () => removeStaff(person));

        staffList.appendChild(row);
    }
}

// "Add staff" button
addForm.addEventListener("submit", async (event) => {
    // Stop the page reloading, we send the data ourselves
    event.preventDefault();
    addMessage.hidden = true;

    const button = document.getElementById("add-staff-button");
    button.disabled = true;
    button.textContent = "Adding...";

    const newStaff = {
        email: document.getElementById("staff-email").value.trim(),
        password: document.getElementById("staff-password").value
    };

    try {
        const response = await fetch("/api/staff", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(newStaff)
        });
        const result = await response.json();

        if (response.ok) {
            showMessage(addMessage, newStaff.email + " has been added. They can log in now.", false);
            addForm.reset();   // clear the boxes
            loadStaff();       // show them in the list
        } else {
            // e.g. "Email is already registered"
            showMessage(addMessage, result.message || "Couldn't add that staff member.", true);
        }
    } catch (error) {
        showMessage(addMessage, "Can't reach the server. Make sure it's running.", true);
    }

    button.disabled = false;
    button.textContent = "Add staff";
});

// Deletes a staff member after checking with the admin first
async function removeStaff(person) {
    // confirm() shows a pop-up with OK and Cancel. Cancel = stop here.
    const sure = confirm("Remove " + person.email + "? They won't be able to log in any more.");
    if (!sure) {
        return;
    }

    try {
        const response = await fetch("/api/staff/" + person.id, { method: "DELETE" });

        if (response.ok) {
            showMessage(staffMessage, person.email + " has been removed.", false);
            loadStaff();
        } else {
            showMessage(staffMessage, "Couldn't remove " + person.email + ". Please try again.", true);
        }
    } catch (error) {
        showMessage(staffMessage, "Can't reach the server. Make sure it's running.", true);
    }
}
