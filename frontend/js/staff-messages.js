/* ==========================================================
   Claimed - js/staff-messages.js
   Loaded at the bottom of staff/messages.html, AFTER js/staff-common.js.

   1. Shows every Contact Us message sent to this venue (GET /api/contact).
   2. The All / Not replied / Replied buttons filter the list.
   3. "Reply" opens a box under the message. "Send reply" saves the reply
      and emails it to the person (POST /api/contact/<id>/reply).
      After that the card shows what was said, who replied and when.
   4. "Delete" removes a message for good (DELETE /api/contact/<id>).
   ========================================================== */

const messageList = document.getElementById("message-list");

// All the messages from the backend, so filtering doesn't need to ask again
let allMessages = [];

// Which filter button is picked: "all", "new" or "replied"
let currentFilter = "all";

// Start everything when the page opens
loadPage();

async function loadPage() {
    // The admin and staff pages have different login checks and sidebars.
    // Use the correct function depending on which page opened this script.
    const page = typeof startAdminPage === "function"
        ? await startAdminPage()
        : await startStaffPage();

    // Stop loading messages if the login or venue check failed.
    if (page === null) return;

    try {
        const response = await fetch("/api/contact");
        if (!response.ok) {
            throw new Error("Could not load messages");
        }

        const result = await response.json();
        allMessages = result.messages;
        showMessages();
    } catch (error) {
        messageList.innerHTML = '<li class="muted">Couldn\'t load messages. Make sure the server is running.</li>';
    }
}

// Builds one card for each message that matches the current filter
function showMessages() {
    const notReplied = allMessages.filter(message => !message.replied).length;
    document.getElementById("message-count").textContent = "(" + notReplied + " not replied)";

    // The staff sidebar has a counter for unanswered messages.
    // Only update it if the page has loaded the function for that counter.
    if (typeof showMessagesCount === "function") {
        showMessagesCount(notReplied);
    }

    // Only keep the messages the filter wants
    let toShow = allMessages;
    if (currentFilter === "new") {
        toShow = allMessages.filter(message => !message.replied);
    } else if (currentFilter === "replied") {
        toShow = allMessages.filter(message => message.replied);
    }

    messageList.innerHTML = "";   // clear the old list

    if (toShow.length === 0) {
        const empty = allMessages.length === 0
            ? "No messages yet. When someone uses the Contact Us form and picks your venue, it shows up here."
            : "No messages here.";
        messageList.innerHTML = '<li class="muted"></li>';
        messageList.firstChild.textContent = empty;
        return;
    }

    for (const message of toShow) {
        messageList.appendChild(makeMessageCard(message));
    }
}

// Makes the card for one message
function makeMessageCard(message) {
    const card = document.createElement("li");
    card.className = "message-card";

    // Orange line down the left of messages that still need a reply
    if (!message.replied) {
        card.classList.add("not-replied");
    }

    card.innerHTML =
        '<div class="message-top">' +
            '<span class="avatar"></span>' +
            '<span class="message-from">' +
                '<strong class="message-name"></strong>' +
                '<span class="message-email"></span>' +
            '</span>' +
            '<span class="message-date"></span>' +
            '<span class="status"></span>' +
        '</div>' +
        '<p class="message-text"></p>';

    // textContent (not innerHTML) so anything people typed is shown safely
    card.querySelector(".avatar").textContent = message.name[0].toUpperCase();
    card.querySelector(".message-name").textContent = message.name;
    card.querySelector(".message-email").textContent = message.email;
    card.querySelector(".message-date").textContent = formatDateTime(message.created_on);
    card.querySelector(".message-text").textContent = message.message;

    // Green "Replied", or orange if it still needs something doing
    const status = card.querySelector(".status");
    if (!message.replied) {
        status.textContent = "Not replied";
        status.classList.add("orange");
    } else if (!message.reply_emailed) {
        status.textContent = "Not emailed";
        status.classList.add("orange");
    } else {
        status.textContent = "Replied";
        status.classList.add("green");
    }

    // Replied already: show the reply. Not yet: show the Reply button and box.
    if (message.replied) {
        card.appendChild(makeReplyBox(message));
    } else {
        card.appendChild(makeReplyForm(message));
    }

    // Delete is on every card, e.g. for spam
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "remove-button delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteMessage(message));
    card.querySelector(".message-actions").appendChild(deleteButton);

    return card;
}

// The "Reply" button, and the box that opens when you click it
function makeReplyForm(message) {
    const wrapper = document.createElement("div");

    wrapper.innerHTML =
        '<div class="message-actions">' +
            '<button type="button" class="text-button save-button reply-button">Reply</button>' +
        '</div>' +
        // "hidden" keeps the box closed until Reply is clicked
        '<form class="reply-form" hidden>' +
            '<label>' +
                'Your reply to <span class="reply-to"></span>' +
                '<textarea rows="4" maxlength="2000" required></textarea>' +
            '</label>' +
            '<div class="reply-buttons">' +
                '<button type="submit" class="btn btn-orange send-button">Send reply</button>' +
                '<button type="button" class="text-button cancel-button">Cancel</button>' +
            '</div>' +
        '</form>';

    wrapper.querySelector(".reply-to").textContent = message.name;

    const form = wrapper.querySelector(".reply-form");
    const box = form.querySelector("textarea");
    const replyButton = wrapper.querySelector(".reply-button");

    replyButton.addEventListener("click", () => {
        form.hidden = false;
        replyButton.hidden = true;   // the box is open, so the button isn't needed
        box.focus();
    });

    wrapper.querySelector(".cancel-button").addEventListener("click", () => {
        form.hidden = true;
        replyButton.hidden = false;
        box.value = "";
    });

    form.addEventListener("submit", (event) => {
        // Stop the page reloading, we send it ourselves
        event.preventDefault();
        sendReply(message, box.value.trim(), form);
    });

    return wrapper;
}

// What the venue said back, who said it and when
function makeReplyBox(message) {
    const wrapper = document.createElement("div");

    wrapper.innerHTML =
        '<div class="reply-box">' +
            '<span class="reply-label"></span>' +
            '<p class="reply-text"></p>' +
            '<p class="reply-warning" hidden>' +
                'This reply was saved but couldn\'t be emailed. ' +
                '<a class="orange-link">Send it from your email app</a>' +
            '</p>' +
        '</div>' +
        '<div class="message-actions"></div>';

    wrapper.querySelector(".reply-label").textContent =
        "Reply from " + (message.replied_by || "your venue") + " · " + formatDateTime(message.replied_on);
    wrapper.querySelector(".reply-text").textContent = message.reply;

    // Saved but not emailed: give them a link that opens their own email app with it filled in
    if (!message.reply_emailed) {
        const warning = wrapper.querySelector(".reply-warning");
        warning.hidden = false;
        warning.querySelector("a").href = makeMailtoLink(message);
    }

    return wrapper;
}

// A mailto: link that opens the person's email app with the reply filled in
function makeMailtoLink(message) {
    const venueName = message.venue || "our venue";
    const body =
        "Hi " + message.name + ",\n\n" +
        message.reply + "\n\n" +
        venueName + "\n\n" +
        "----------\n" +
        "Your message:\n" +
        message.message;

    // encodeURIComponent makes spaces, new lines etc. safe to put in a link
    return "mailto:" + message.email +
        "?subject=" + encodeURIComponent("Re: your message to " + venueName) +
        "&body=" + encodeURIComponent(body);
}

// Sends the reply to the backend, which saves it and emails it
async function sendReply(message, replyText, form) {
    const sendButton = form.querySelector(".send-button");
    sendButton.disabled = true;
    sendButton.textContent = "Sending...";

    try {
        const response = await fetch("/api/contact/" + message._id + "/reply", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reply: replyText })
        });
        const result = await response.json();

        if (!response.ok) {
            showPageMessage(result.message || "Couldn't send your reply. Please try again.", true);
            sendButton.disabled = false;
            sendButton.textContent = "Send reply";
            return;
        }

        // Swap the old message for the updated one (now with the reply) and redraw the list
        allMessages = allMessages.map(other => other._id === message._id ? result.message : other);
        showMessages();

        if (result.emailed) {
            showPageMessage("Your reply was emailed to " + message.email + ".", false);
        } else {
            showPageMessage("Your reply was saved, but it couldn't be emailed. " +
                "Use \"Send it from your email app\" on the message to send it yourself.", true);
        }
    } catch (error) {
        showPageMessage("Can't reach the server, so your reply wasn't sent.", true);
        sendButton.disabled = false;
        sendButton.textContent = "Send reply";
    }
}

// Deletes a message after checking first
async function deleteMessage(message) {
    // confirm() shows a pop-up with OK and Cancel. Cancel = stop here.
    const sure = confirm("Delete the message from " + message.name + "? This can't be undone.");
    if (!sure) return;

    try {
        const response = await fetch("/api/contact/" + message._id, { method: "DELETE" });
        if (!response.ok) throw new Error("Delete failed");

        allMessages = allMessages.filter(other => other._id !== message._id);
        showMessages();
        showPageMessage("Message from " + message.name + " deleted.", false);
    } catch (error) {
        showPageMessage("Couldn't delete that message. Please try again.", true);
    }
}

// "2026-11-25T09:44:00Z" -> "25 Nov 2026, 09:44"
function formatDateTime(dateString) {
    if (!dateString) return "–";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IE", { day: "numeric", month: "short", year: "numeric" }) +
        ", " + date.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" });
}

// The message under the page intro: red box if isError is true, green box if not
function showPageMessage(text, isError) {
    const box = document.getElementById("page-message");
    box.textContent = text;
    box.className = isError ? "form-message error" : "form-message success";
    box.hidden = false;
}

// The All / Not replied / Replied buttons
for (const button of document.querySelectorAll(".filter-button")) {
    button.addEventListener("click", () => {
        // Move the orange highlight to the clicked button
        document.querySelector(".filter-button.active").classList.remove("active");
        button.classList.add("active");

        currentFilter = button.dataset.filter;
        showMessages();
    });
}
