// Sends notification emails to customers using Resend.
// This function will be shared by the report confirmation,
// match notification and collection confirmation emails.
async function sendNotificationEmail(email, subject, message, replyTo = "") {

    // Use a separate API key for customer notifications so that
    // changes here do not affect the existing password reset service.
    const apiKey = process.env.RESEND_NOTIFICATION_API_KEY;
    const senderEmail = process.env.RESEND_FROM_EMAIL;

    // Both the API key and sender address must be configured
    // before we can send emails through Resend.
    if (!apiKey || !senderEmail) {
        throw new Error("Notification email configuration is missing");
    }

    // Build the email using the recipient, subject and message
    // provided by whichever part of the system calls this function.
    const emailDetails = {
        from: "Claimed <" + senderEmail + ">",
        to: [email],
        subject: subject,
        text: message
    };

    // If the venue has a contact email, use it as the reply address.
    // When the customer presses Reply, their message will go directly
    // to the venue instead of the Claimed sending address.
    if (replyTo) {
        emailDetails.reply_to = replyTo;
    }

    // Send the email details to Resend using its email API.
    // The API key authorises the request and must never be exposed
    // to the frontend or included directly in the source code.
    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            "Authorization": "Bearer " + apiKey,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(emailDetails),

        // Stop waiting after 10 seconds if Resend does not respond.
        // This prevents an unresponsive email service from holding
        // up the customer's request for too long.
        signal: AbortSignal.timeout(10000)
    });

    // If Resend rejects the request, throw an error so the calling
    // function knows that the email was not successfully submitted.
    // This will also allow us to handle failed emails later.
    if (!response.ok) {
        console.error("Notification email request failed:", response.status);
        throw new Error("Failed to send notification email");
    }

    // Resend returns an email ID when it accepts the request.
    // Return this ID so we can identify the email later if needed.
    // An accepted request does not guarantee inbox delivery.
    const result = await response.json();

    return result.id;
}

// Export the function so other backend files can send notifications
// without having to repeat the Resend API request each time.
module.exports = { sendNotificationEmail };