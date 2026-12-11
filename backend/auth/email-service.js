// Reuse the shared email service for password resets and customer replies.
const { sendNotificationEmail } = require("./notification-email-service");


// Sends the password reset link to the user's email.
async function sendPasswordResetEmail(email, resetLink) {

    const subject = "Reset your Claimed password";

    // Include the reset link and explain when it expires.
    const message = "You requested a password reset for your Claimed account.\n\n" +
        "Click this link to reset your password:\n" +
        resetLink + "\n\n" +
        "This link expires in 15 minutes.\n\n" +
        "If you did not request this, you can ignore this email.";

    // Use our verified Claimed email domain instead of the
    // Resend testing address, which restricts email recipients.
    await sendNotificationEmail(email, subject, message);

    return true;
}


// Sends a venue's reply to someone who used the Contact Us form.
// Used by POST /api/contact/:id/reply in router/routes.js.
// "contact" is the saved message (name, email, message, venue).
async function sendContactReply(contact, replyText, staffEmail) {

    // Include the venue name and original enquiry in the reply.
    const subject = "Re: your message to " + contact.venue;

    const message = "Hi " + contact.name + ",\n\n" +
        replyText + "\n\n" +
        contact.venue + " (via Claimed)\n\n" +
        "----------\n" +
        "Your message:\n" +
        contact.message;

    // Send through our verified Claimed email domain.
    await sendNotificationEmail(
        contact.email,
        subject,
        message,
        staffEmail
    );

    return true;
}

// Export the functions so other backend files can use them.
module.exports = { sendPasswordResetEmail, sendContactReply };