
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

// Export the function so auth-service.js can use it
module.exports = { sendPasswordResetEmail };
