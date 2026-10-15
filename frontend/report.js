/* =========================================================

   WHAT THIS FILE DOES
   1. Categories + the questions for each one
   2. Venues + their locations
   3. Moving between the 5 steps
   4. Questions, shown one at a time
   5. Where and when
   6. Review + submit

   BACKEND TO-DO (search this file for "BACKEND 1", "BACKEND 2"...)
   BACKEND 1 - Questions for each category are hardcoded below. Later they should be
               loaded from the database (admins edit them on "Categories & questions").
   BACKEND 2 - The venue list and each venue's locations are made-up placeholder data.
               Replace with real venues from the database.
   BACKEND 3 - Submit doesn't send anything yet, it only prints the report to the
               browser console. Needs POST /api/lost-reports to save it, run the
               matching and email the private link. The data it gets is shown there.

   Everything NOT marked BACKEND is finished frontend code and works without a server.

   Needs main.js loaded first (uses Claimed.svg / renderIcons for the icons):
     <script src="main.js"></script>
     <script src="report.js"></script>
   ========================================================= */

(function () {
    "use strict";

    const svg = window.Claimed.svg;

    /* ---------- 1. Categories and their questions ----------
       >>> BACKEND 1 <<<
       Admins will be able to edit these on the "Categories & questions" page,
       so later this object should be loaded from the server instead
       (e.g. GET /api/categories/phone/questions). Keep the same shape and nothing
       else in this file needs to change.

       Each question has:
         id       - the key its answer is saved under (this is what the backend receives)
         label    - short name, shown on the review page
         title    - the big question at the top of the page
         help     - the grey hint under it
         type     - "select", "text", "number" or "textarea"
         options  - only for "select"
         placeholder - optional example answer
       Every question can be skipped ("I don't know"), so nothing here is required. */

    const COLOURS = ["Black", "White", "Grey", "Silver", "Gold", "Blue", "Red", "Green",
                     "Pink", "Purple", "Brown", "Beige", "Orange", "Yellow", "Multi-coloured"];

    const CATEGORIES = {
        phone: {
            name: "Phone", icon: "phone",
            questions: [
                { id: "brand", label: "Brand", title: "What brand is the phone?", help: "Choose the manufacturer shown on the device.",
                  type: "select", options: ["Apple", "Samsung", "Google", "Huawei", "OnePlus", "Motorola", "Xiaomi", "Other"] },
                { id: "model", label: "Model", title: "What model is it?", help: "An approximate model is still useful.",
                  type: "text", placeholder: "e.g. iPhone 14" },
                { id: "colour", label: "Phone colour", title: "What colour is the phone?", help: "The colour of the phone itself.",
                  type: "select", options: COLOURS },
                { id: "case", label: "Case", title: "What does the case look like?", help: "Describe the case rather than the phone itself. Skip if it had no case.",
                  type: "text", placeholder: "e.g. Black silicone case" },
                { id: "lock_screen", label: "Lock screen", title: "What’s on the lock screen?", help: "A photo, name or message can help confirm a match.",
                  type: "textarea", placeholder: "e.g. Photo of a golden retriever" }
            ]
        },
        wallet: {
            name: "Wallet / Purse", icon: "wallet",
            questions: [
                { id: "type", label: "Type", title: "What was it?", help: "Pick the closest one.",
                  type: "select", options: ["Wallet", "Purse", "Card holder", "Phone wallet case", "Other"] },
                { id: "colour", label: "Colour", title: "What colour is it?", help: "The main colour on the outside.",
                  type: "select", options: COLOURS },
                { id: "material", label: "Material", title: "What is it made of?", help: "Your best guess is fine.",
                  type: "select", options: ["Leather", "Fake leather", "Fabric", "Plastic", "Metal", "Other"] },
                { id: "brand", label: "Brand", title: "What brand is it?", help: "Only if you know it.",
                  type: "text", placeholder: "e.g. Fossil" },
                { id: "contents", label: "What was inside", title: "What was inside it?", help: "Don’t include card numbers. Something like “student card and a Leap card” is enough.",
                  type: "textarea", placeholder: "e.g. Student card, Leap card, €20" }
            ]
        },
        keys: {
            name: "Keys", icon: "key",
            questions: [
                { id: "count", label: "Number of keys", title: "How many keys were there?", help: "Your best estimate is fine.",
                  type: "number", placeholder: "e.g. 3" },
                { id: "keyring", label: "Keyring", title: "What’s on the keyring?", help: "Include its colour, shape, words or any charms.",
                  type: "textarea", placeholder: "e.g. Blue fabric tag with white lettering" },
                { id: "car_key", label: "Car key or fob", title: "Was there a car key or fob?", help: "Add the car brand if there was one.",
                  type: "text", placeholder: "e.g. Toyota key with a black fob" }
            ]
        },
        bag: {
            name: "Bag", icon: "bag",
            questions: [
                { id: "type", label: "Type", title: "What kind of bag is it?", help: "Pick the closest one.",
                  type: "select", options: ["Backpack", "Handbag", "Tote bag", "Sports / gym bag", "Laptop bag", "Bum bag", "Other"] },
                { id: "colour", label: "Colour", title: "What colour is it?", help: "The main colour on the outside.",
                  type: "select", options: COLOURS },
                { id: "brand", label: "Brand", title: "What brand is it?", help: "Only if you know it.",
                  type: "text", placeholder: "e.g. North Face" },
                { id: "contents", label: "What was inside", title: "What was inside it?", help: "A few things that stand out will help staff check it’s yours.",
                  type: "textarea", placeholder: "e.g. Grey hoodie, water bottle, chargers" }
            ]
        },
        clothing: {
            name: "Jacket / Clothing", icon: "jacket",
            questions: [
                { id: "type", label: "Type", title: "What was it?", help: "Pick the closest one.",
                  type: "select", options: ["Jacket", "Coat", "Hoodie", "Jumper", "Jersey", "Hat", "Scarf", "Other"] },
                { id: "colour", label: "Colour", title: "What colour is it?", help: "The main colour.",
                  type: "select", options: COLOURS },
                { id: "brand", label: "Brand", title: "What brand is it?", help: "Only if you know it.",
                  type: "text", placeholder: "e.g. Nike" },
                { id: "size", label: "Size", title: "What size is it?", help: "As it says on the label.",
                  type: "text", placeholder: "e.g. M" },
                { id: "details", label: "Details", title: "Anything that makes it stand out?", help: "Logos, badges, rips, something in the pockets.",
                  type: "textarea", placeholder: "e.g. GAA crest on the chest, keys in the left pocket" }
            ]
        },
        headphones: {
            name: "Headphones", icon: "headphones",
            questions: [
                { id: "type", label: "Type", title: "What kind of headphones?", help: "Pick the closest one.",
                  type: "select", options: ["Wireless earbuds", "Over-ear", "On-ear", "Wired earphones"] },
                { id: "brand", label: "Brand", title: "What brand are they?", help: "Choose the brand on the headphones or case.",
                  type: "select", options: ["Apple", "Sony", "Bose", "Beats", "Samsung", "JBL", "Other"] },
                { id: "model", label: "Model", title: "What model are they?", help: "An approximate model is still useful.",
                  type: "text", placeholder: "e.g. AirPods Pro" },
                { id: "colour", label: "Colour", title: "What colour are they?", help: "The main colour.",
                  type: "select", options: COLOURS },
                { id: "case", label: "Case", title: "Anything on the case?", help: "Stickers, a cover, a name or engraving. Skip if there was no case.",
                  type: "textarea", placeholder: "e.g. Pink silicone cover with a keyring" }
            ]
        },
        jewellery: {
            name: "Jewellery", icon: "jewel",
            questions: [
                { id: "type", label: "Type", title: "What was it?", help: "Pick the closest one.",
                  type: "select", options: ["Ring", "Necklace", "Bracelet", "Earrings", "Watch", "Other"] },
                { id: "colour", label: "Metal / colour", title: "What colour or metal is it?", help: "Your best guess is fine.",
                  type: "select", options: ["Gold", "Silver", "Rose gold", "Other metal", "Not metal"] },
                { id: "details", label: "Details", title: "Describe it", help: "Stones, engravings, the clasp, anything that makes it stand out.",
                  type: "textarea", placeholder: "e.g. Thin silver chain with a small heart pendant" }
            ]
        },
        "id-cards": {
            name: "ID / Cards", icon: "id",
            questions: [
                { id: "type", label: "Type", title: "What kind of card is it?", help: "Pick the closest one.",
                  type: "select", options: ["Student card", "Driving licence", "Passport", "Bank card", "Travel card (e.g. Leap)", "Work ID", "Other"] },
                { id: "issuer", label: "Issued by", title: "Who issued it?", help: "The college, bank or company on the card. Never type in a card number.",
                  type: "text", placeholder: "e.g. Maynooth University" },
                { id: "name_on_card", label: "Name on card", title: "What name is on it?", help: "Staff only use this to check it’s yours.",
                  type: "text", placeholder: "e.g. A. Murphy" }
            ]
        },
        other: {
            name: "Other", icon: "plus",
            questions: [
                { id: "item", label: "Item", title: "What did you lose?", help: "A short name for it.",
                  type: "text", placeholder: "e.g. Umbrella" },
                { id: "colour", label: "Colour", title: "What colour is it?", help: "The main colour.",
                  type: "select", options: COLOURS },
                { id: "details", label: "Details", title: "Describe it", help: "Brand, size, anything that makes it stand out.",
                  type: "textarea", placeholder: "e.g. Large black golf umbrella with a wooden handle" }
            ]
        }
    };

    /* ---------- 2. Venues and their locations ----------
       >>> BACKEND 2 <<<
       Placeholder data. Replace with GET /api/venues, and the locations
       with the chosen venue's locations (e.g. GET /api/venues/1/locations).
       The id is what gets sent in the report. */
    const VENUES = [
        { id: 1, name: "Northbank Stadium", address: "12 Riverside Way",
          locations: ["Gate A / West concourse", "Gate B / East concourse", "North stand", "South stand", "Car park"] },
        { id: 2, name: "City Sports Centre", address: "8 Mill Street",
          locations: ["Reception", "Changing rooms", "Gym floor", "Pool", "Car park"] },
        { id: 3, name: "Maynooth University", address: "Maynooth, Co. Kildare",
          locations: ["John Hume Building", "Library", "Student Centre", "Eolas Building", "Sports Complex"] }
    ];

    /* ---------- The report being filled in (sent to the backend at the end) ---------- */
    const report = {
        category: null,      // e.g. "phone"
        answers: {},         // { brand: "Apple", model: "iPhone 14", ... }  (skipped questions are left out)
        venueIds: [],        // e.g. [1, 3]
        location: "",
        date: "",
        timeFrom: "",
        timeUntil: "",
        email: ""
    };

    let questionIndex = 0;
    let editingFromReview = false;   // true when "Edit" on the review page sent us back to a question

    /* ---------- 3. Moving between the steps ---------- */
    const steps = {
        category: document.getElementById("stepCategory"),
        questions: document.getElementById("stepQuestions"),
        where: document.getElementById("stepWhere"),
        review: document.getElementById("stepReview"),
        sent: document.getElementById("stepSent")
    };
    const progressBar = document.getElementById("progressBar");

    function showStep(name) {
        Object.keys(steps).forEach(function (key) {
            steps[key].hidden = key !== name;
        });

        // Progress bar widths roughly match the Figma wireframes
        const progress = { category: 18, where: 62, review: 88, sent: 100 };
        if (name === "questions") {
            const total = currentQuestions().length;
            progressBar.style.width = (22 + ((questionIndex + 1) / total) * 32) + "%";
        } else {
            progressBar.style.width = progress[name] + "%";
        }

        window.scrollTo(0, 0);
        // Move keyboard / screen reader focus to the new heading
        const heading = steps[name].querySelector("h1");
        if (heading) {
            heading.setAttribute("tabindex", "-1");
            heading.focus({ preventScroll: true });
        }
    }

    function currentQuestions() {
        return CATEGORIES[report.category].questions;
    }

    /* ---------- 3a. Step 1: category grid ---------- */
    const categoryGrid = document.getElementById("categoryGrid");

    Object.keys(CATEGORIES).forEach(function (key) {
        const cat = CATEGORIES[key];
        const button = document.createElement("button");
        button.type = "button";
        button.className = "category-card";
        button.dataset.category = key;
        button.innerHTML =
            '<span class="category-icon">' + svg(cat.icon, 25) + "</span>" +
            "<strong>" + cat.name + "</strong>" +
            '<span class="icon chevron">' + svg("chevron", 15) + "</span>";
        button.addEventListener("click", function () { chooseCategory(key); });
        categoryGrid.appendChild(button);
    });

    function chooseCategory(key) {
        // Changing category throws away the old answers, since the questions are different
        if (report.category !== key) report.answers = {};
        report.category = key;
        questionIndex = 0;
        showQuestion();
    }

    /* ---------- 4. Questions, one at a time ---------- */
    const questionCount = document.getElementById("questionCount");
    const questionTitle = document.getElementById("questionTitle");
    const questionHelp = document.getElementById("questionHelp");
    const questionField = document.getElementById("questionField");
    const questionError = document.getElementById("questionError");
    const questionNext = document.getElementById("questionNext");

    // Builds the right input for a question and fills in any answer already given
    function buildInput(q) {
        let input;
        if (q.type === "select") {
            input = document.createElement("select");
            input.innerHTML = '<option value="">Choose one</option>' +
                q.options.map(function (o) { return "<option>" + o + "</option>"; }).join("");
        } else if (q.type === "textarea") {
            input = document.createElement("textarea");
            input.rows = 3;
        } else {
            input = document.createElement("input");
            input.type = q.type;
            if (q.type === "number") input.min = "1";
        }
        input.id = "answer";
        input.name = q.id;
        if (q.placeholder) input.placeholder = q.placeholder;
        input.value = report.answers[q.id] || "";
        return input;
    }

    function showQuestion() {
        const questions = currentQuestions();
        const q = questions[questionIndex];

        questionCount.textContent = "Question " + (questionIndex + 1) + " of " + questions.length;
        questionTitle.textContent = q.title;
        questionHelp.textContent = q.help;
        questionError.hidden = true;

        // Swap the old input for the new one
        const label = document.createElement("label");
        label.className = "field";
        label.innerHTML = "<span>" + q.label + "</span>";
        label.appendChild(buildInput(q));
        questionField.replaceChildren(label);

        questionNext.textContent = editingFromReview ? "Save" :
            (questionIndex === questions.length - 1 ? "Continue" : "Next");

        showStep("questions");
    }

    function saveAnswer() {
        const q = currentQuestions()[questionIndex];
        const value = document.getElementById("answer").value.trim();
        if (value) report.answers[q.id] = value;
        else delete report.answers[q.id];
        return value;
    }

    function nextQuestion() {
        if (editingFromReview) {
            editingFromReview = false;
            showReview();
        } else if (questionIndex < currentQuestions().length - 1) {
            questionIndex++;
            showQuestion();
        } else {
            showStep("where");
        }
    }

    questionNext.addEventListener("click", function () {
        // Next needs an answer, otherwise they should press skip
        if (!saveAnswer()) {
            questionError.hidden = false;
            document.getElementById("answer").focus();
            return;
        }
        nextQuestion();
    });

    // Hide the error as soon as they start answering
    questionField.addEventListener("input", function () { questionError.hidden = true; });

    document.getElementById("skipButton").addEventListener("click", function () {
        delete report.answers[currentQuestions()[questionIndex].id];
        nextQuestion();
    });

    document.getElementById("questionBack").addEventListener("click", function () {
        saveAnswer();
        if (editingFromReview) {
            editingFromReview = false;
            showReview();
        } else if (questionIndex > 0) {
            questionIndex--;
            showQuestion();
        } else {
            showStep("category");
        }
    });

    /* ---------- 5. Where and when ---------- */
    const venueList = document.getElementById("venueList");
    const locationSelect = document.getElementById("locationSelect");
    const lostDate = document.getElementById("lostDate");

    // Can't pick a date in the future
    lostDate.max = new Date().toISOString().slice(0, 10);
    lostDate.addEventListener("input", function () { document.getElementById("dateError").hidden = true; });

    VENUES.forEach(function (venue) {
        const label = document.createElement("label");
        label.className = "choice";
        label.innerHTML =
            '<input type="checkbox" name="venue" value="' + venue.id + '">' +
            "<span><strong>" + venue.name + "</strong><small>" + venue.address + "</small></span>";
        venueList.appendChild(label);
    });

    // Ticking a venue highlights it and updates the "Where in the venue?" list
    venueList.addEventListener("change", function (e) {
        e.target.closest(".choice").classList.toggle("selected", e.target.checked);
        document.getElementById("venueError").hidden = true;
        updateLocations();
    });

    function updateLocations() {
        const chosen = VENUES.filter(function (v) {
            return venueList.querySelector('input[value="' + v.id + '"]').checked;
        });
        const previous = locationSelect.value;
        let html = '<option value="">Not sure</option>';
        chosen.forEach(function (venue) {
            // With more than one venue ticked, group the locations under each venue name
            html += chosen.length > 1 ? '<optgroup label="' + venue.name + '">' : "";
            venue.locations.forEach(function (loc) {
                const value = venue.name + " – " + loc;
                html += '<option value="' + value + '">' + loc + "</option>";
            });
            html += chosen.length > 1 ? "</optgroup>" : "";
        });
        locationSelect.innerHTML = html;
        locationSelect.value = previous;            // keep their choice if it's still there
        if (locationSelect.value !== previous) locationSelect.value = "";
    }

    document.getElementById("whereBack").addEventListener("click", function () {
        questionIndex = currentQuestions().length - 1;
        showQuestion();
    });

    document.getElementById("whereNext").addEventListener("click", function () {
        report.venueIds = Array.from(venueList.querySelectorAll("input:checked")).map(function (i) {
            return Number(i.value);
        });
        report.location = locationSelect.value;
        report.date = lostDate.value;
        report.timeFrom = document.getElementById("timeFrom").value;
        report.timeUntil = document.getElementById("timeUntil").value;

        // A venue and a date are needed, the rest is optional
        const noVenue = report.venueIds.length === 0;
        const noDate = !report.date;
        document.getElementById("venueError").hidden = !noVenue;
        document.getElementById("dateError").hidden = !noDate;
        if (noVenue || noDate) return;

        showReview();
    });

    /* ---------- 6. Review + submit ---------- */
    const answerList = document.getElementById("answerList");

    function formatWhen() {
        const date = new Date(report.date + "T00:00");
        let text = date.toLocaleDateString("en-IE", { weekday: "short", day: "numeric", month: "short" });
        if (report.timeFrom && report.timeUntil) text += ", " + report.timeFrom + "–" + report.timeUntil;
        else if (report.timeFrom) text += ", from " + report.timeFrom;
        else if (report.timeUntil) text += ", before " + report.timeUntil;
        return text;
    }

    function addRow(label, value, onEdit) {
        const row = document.createElement("div");
        row.className = "answer-row";
        row.innerHTML = "<span><small></small><strong></strong></span>" +
            '<button type="button">Edit</button>';
        // textContent so whatever they typed is shown as plain text
        row.querySelector("small").textContent = label;
        row.querySelector("strong").textContent = value;
        if (value === "Skipped") row.querySelector("strong").classList.add("skipped");
        row.querySelector("button").setAttribute("aria-label", "Edit " + label);
        row.querySelector("button").addEventListener("click", onEdit);
        answerList.appendChild(row);
    }

    function showReview() {
        answerList.replaceChildren();

        addRow("Item", CATEGORIES[report.category].name, function () { showStep("category"); });

        currentQuestions().forEach(function (q, i) {
            addRow(q.label, report.answers[q.id] || "Skipped", function () {
                questionIndex = i;
                editingFromReview = true;
                showQuestion();
            });
        });

        const venueNames = VENUES.filter(function (v) { return report.venueIds.indexOf(v.id) !== -1; })
            .map(function (v) { return v.name; }).join(", ");
        const goToWhere = function () { showStep("where"); };
        addRow("Venue", venueNames, goToWhere);
        if (report.location) addRow("Location", report.location.split(" – ").pop(), goToWhere);
        addRow("When", formatWhen(), goToWhere);

        showStep("review");
    }

    const reportForm = document.getElementById("reportForm");
    const emailInput = document.getElementById("emailInput");
    const emailError = document.getElementById("emailError");

    emailInput.addEventListener("input", function () { emailError.hidden = true; });

    reportForm.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!emailInput.checkValidity()) {
            emailError.hidden = false;
            emailInput.focus();
            return;
        }
        report.email = emailInput.value.trim();

        /* >>> BACKEND 3 <<<
           This is what gets sent. For now it's just printed to the console.
           Swap the console.log + showStep for something like:

             fetch("/api/lost-reports", {
                 method: "POST",
                 headers: { "Content-Type": "application/json" },
                 body: JSON.stringify(data)
             }).then(function (res) {
                 if (res.ok) showStep("sent");
                 // else show an error message on the page
             });

           The backend then saves it, runs the matching and emails the private link. */
        const data = {
            category: report.category,
            answers: report.answers,
            venue_ids: report.venueIds,
            location: report.location,
            date: report.date,
            time_from: report.timeFrom,
            time_until: report.timeUntil,
            email: report.email
        };
        console.log("Report that would be sent to the backend:", data);
        showStep("sent");
    });

    /* ---------- 7. Start ----------
       report.html?category=phone (from the home page cards) skips straight to the questions */
    const fromUrl = new URLSearchParams(window.location.search).get("category");
    if (fromUrl && CATEGORIES[fromUrl]) chooseCategory(fromUrl);
    else showStep("category");
})();
