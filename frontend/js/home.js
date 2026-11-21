
/*
    Claimed - js/home.js (HOME PAGE)

    This file handles the Contact Us form on the home page.
    When someone sends a message, it gets sent to the backend
    and saved in MongoDB.
*/

// Find the contact form and thank-you message on the page.
const contactForm = document.getElementById("contactForm");
const contactThanks = document.getElementById("contactThanks");

// Runs when someone clicks the Send message button.
contactForm.addEventListener("submit", async function (event) {

    // Stop the page from reloading when the form is submitted.
    event.preventDefault();

    // Get the details that the user entered in the form.
    const formData = new FormData(contactForm);

    const name = formData.get("name");
    const email = formData.get("email");
    const message = formData.get("message");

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
                message: message
            })
        });

        // Check if the backend received and saved the message.
        if (!response.ok) {
            throw new Error("Message could not be sent.");
        }

        // Hide the form and show the thank-you message.
        // This only happens if the backend saved the message.
        contactForm.hidden = true;
        contactThanks.hidden = false;

    } catch (error) {

        // Show an error if the message could not be sent.
        alert("Could not send your message. Please try again.");

    } finally {

        // Change the button back to normal.
        sendButton.disabled = false;
        sendButton.textContent = "Send message";
    }
});
