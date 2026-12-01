
 // Sends the password reset link to the user's email
async function sendPasswordResetEmail(email, resetLink) {

    // Make sure the email API key is set up
    if (!process.env.RESEND_API_KEY) {
        throw new Error("Resend API key is missing");
    }

    // Send the reset email using Resend
    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            "Authorization": "Bearer " + process.env.RESEND_API_KEY,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from: "Claimed <onboarding@resend.dev>",
            to: [email],
            subject: "Reset your Claimed password",
            text: "You requested a password reset for your Claimed account.\n\n" +
                  "Click this link to reset your password:\n" +
                  resetLink + "\n\n" +
                  "This link expires in 15 minutes.\n\n" +
                  "If you did not request this, you can ignore this email."
        })
    });

    // Check if the email was sent successfully
    if (!response.ok) {
        const error = await response.json();
        console.log("Email sending failed:", error.message);
        throw new Error("Failed to send password reset email");
    }

    return true;
}

// Sends a venue's reply to someone who used the Contact Us form.
// Used by POST /api/contact/:id/reply in router/routes.js.
// "contact" is the saved message (name, email, message, venue).
async function sendContactReply(contact, replyText, staffEmail) {

    // Make sure the email API key is set up
    if (!process.env.RESEND_API_KEY) {
        throw new Error("Resend API key is missing");
    }

    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            "Authorization": "Bearer " + process.env.RESEND_API_KEY,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from: "Claimed <onboarding@resend.dev>",
            to: [contact.email],
            // If the person hits "Reply" in their email app, it goes to the staff member
            reply_to: staffEmail,
            subject: "Re: your message to " + contact.venue,
            // Their original message goes underneath, like a normal email reply
            text: "Hi " + contact.name + ",\n\n" +
                  replyText + "\n\n" +
                  contact.venue + " (via Claimed)\n\n" +
                  "----------\n" +
                  "Your message:\n" +
                  contact.message
        })
    });

    if (!response.ok) {
        const error = await response.json();
        console.log("Email sending failed:", error.message);
        throw new Error("Failed to send reply email");
    }

    return true;
}

// Export the functions so other backend files can use them
module.exports = { sendPasswordResetEmail, sendContactReply };
