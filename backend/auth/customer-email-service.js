const notificationEmailService = require("./notification-email-service")

// These are the customer answers that can be included in
// the confirmation email. Internal fields such as matching
// IDs, report statuses and deletion timers are not included.
const reportFields = {
    category: "Item category",

    // Device details
    device_type: "Device type",
    device_type_other: "Other device type",
    device_brand: "Device brand",
    device_brand_other: "Other device brand",
    device_model: "Device model",
    device_colour: "Device colour",
    device_colour_other: "Other device colour",
    device_has_case: "Has a case",
    device_case_colour: "Case colour",
    device_case_design: "Case design",
    device_case_other: "Other case details",
    device_lock_screen: "Lock screen",
    device_lock_screen_other: "Other lock screen details",

    // Wallet details
    wallet_type: "Wallet type",
    wallet_type_other: "Other wallet type",
    wallet_colour: "Wallet colour",
    wallet_colour_other: "Other wallet colour",
    wallet_material: "Wallet material",
    wallet_material_other: "Other wallet material",
    wallet_design: "Wallet design",
    wallet_design_other: "Other wallet design",

    // Key details
    keys: "Key type",
    keys_count: "Number of keys",
    keys_keyring: "Has a keyring",
    keys_keyring_look: "Keyring appearance",
    keys_keyring_look_other: "Other keyring details",

    // Bag details
    bag_type: "Bag type",
    bag_type_other: "Other bag type",
    bag_colour: "Bag colour",
    bag_colour_other: "Other bag colour",
    bag_size: "Bag size",
    bag_design: "Bag design",
    bag_design_other: "Other bag design",
    bag_brand: "Bag brand",
    bag_brand_other: "Other bag brand",

    // Clothing details
    clothing_type: "Clothing type",
    clothing_type_other: "Other clothing type",
    clothing_colour: "Clothing colour",
    clothing_colour_other: "Other clothing colour",
    clothing_size: "Clothing size",
    clothing_design: "Clothing design",
    clothing_design_other: "Other clothing design",
    clothing_brand: "Clothing brand",
    clothing_brand_other: "Other clothing brand",

    // Headphone details
    headphones_type: "Headphone type",
    headphones_type_other: "Other headphone type",
    headphones_brand: "Headphone brand",
    headphones_brand_other: "Other headphone brand",
    headphones_colour: "Headphone colour",
    headphones_colour_other: "Other headphone colour",
    headphones_has_case: "Has a case",
    headphones_case_colour: "Case colour",

    // Jewellery details
    jewellery_type: "Jewellery type",
    jewellery_type_other: "Other jewellery type",
    jewellery_colour: "Jewellery colour",
    jewellery_colour_other: "Other jewellery colour",
    jewellery_style: "Jewellery style",
    jewellery_style_other: "Other jewellery style",

    // ID details
    id_type: "ID type",
    id_type_other: "Other ID type",
    id_issuer: "ID issuer",
    id_in_holder: "ID in a holder",
    id_holder_description: "ID holder description",

    // Other item details
    other_item_name: "Item name",
    other_colour: "Item colour",
    other_colour_other: "Other item colour",
    other_size: "Item size",
    other_size_other: "Other item size",
    other_material: "Item material",
    other_material_other: "Other item material",

    other_features: "Other features",

    // Where and when the item was lost
    venue: "Venue",
    venue_location: "Location within venue",
    venue_location_other: "Other location",
    date: "Date lost",
    time: "Time lost",
    time_period: "Time period",

    extra_details: "Additional details"
};

// Turn the saved customer report into readable text for
// the confirmation email.
function formatReportDetails(report) {
    const details = [];

    for (const field of Object.keys(reportFields)) {
        let value = report[field];

        // Skip unanswered questions so customers only see
        // the information they actually provided.
        if (value === undefined || value === null || value === "") {
            continue;
        }

        // Display the lost date without the MongoDB timestamp.
        if (field === "date" && value instanceof Date) {
            value = value.toISOString().split("T")[0];
        }

        details.push(reportFields[field] + ": " + value);
    }

    return details.join("\n");
}

// Send a confirmation email after a customer's lost item
// report has been successfully saved in MongoDB.
async function sendReportConfirmationEmail(report, venue) {

    const details = formatReportDetails(report);

    let message =
        "Hello,\n\n" +
        "Thank you for submitting your lost item report through Claimed.\n\n" +
        "Your report has been successfully registered.\n\n" +
        "YOUR REPORT DETAILS\n" +
        "--------------------\n" +
        "Report reference: " + report._id + "\n" +
        details + "\n\n" +
        "The venue's staff will review your report. " +
        "We will notify you if a match is confirmed.\n\n";

    // If the venue has configured a contact email, allow
    // the customer to reply directly to the venue's staff.
    if (venue.contactEmail) {
        message +=
            "If you have any questions about your report, " +
            "you can reply directly to this email.\n\n";
    } else {
        message +=
            "Please contact the venue directly if you have " +
            "any questions about your report.\n\n";
    }

    message += "Kind regards,\nThe Claimed Team";

    return notificationEmailService.sendNotificationEmail(
        report.email,
        "Claimed - Lost Item Report Confirmation",
        message,
        venue.contactEmail || undefined
    );
}

// Sends a confirmation email to the customer when staff
// approve a match for their lost item.
async function sendMatchConfirmationEmail(report, venue, matchingId) {

    // Build the email using the customer's report, the venue
    // name and the matching reference generated by the system.
    let message =
        "Hello,\n\n" +
        "Good news! The staff at " + venue.name +
        " have identified a match for your lost item report.\n\n" +

        // Include the basic matching details so the customer
        // knows which report the email is referring to.
        "MATCH DETAILS\n" +
        "--------------------\n" +
        "Matching reference: " + matchingId + "\n" +
        "Venue: " + venue.name + "\n" +
        "Item category: " + report.category + "\n\n";

    // Check if the venue has added a contact email
    // through its venue settings page.
    if (venue.contactEmail) {

        // The customer can reply directly to the email
        // to arrange a collection date and time with staff.
        message +=
            "Please reply to this email to arrange a suitable " +
            "date and time to collect your item.\n\n";

    } else {

        // If no contact email has been added, the customer
        // will need to contact the venue themselves.
        message +=
            "Please contact the venue directly to arrange " +
            "a suitable date and time to collect your item.\n\n";
    }

    // Ask the customer to keep their matching reference.
    // Staff can use this number to find the matched reports
    // in the system when the customer arrives.
    message +=
        "Please keep your matching reference available when " +
        "contacting the venue or collecting your item.\n\n";

    // Having a matching reference does not prove that the
    // item belongs to the customer. Staff may still need
    // to check ownership before handing over the item.
    message +=
        "Venue staff may ask you to provide proof of ownership " +
        "before returning the item.\n\n";

    // Add the closing message to finish the email.
    message += "Kind regards,\nThe Claimed Team";

    // Use our existing notification email service to send
    // the email to the address provided in the lost report.
    // Set the venue's contact email as the reply-to address
    // if one is available.
    return notificationEmailService.sendNotificationEmail(
        report.email,
        "Claimed - Match Found for Your Lost Item",
        message,
        venue.contactEmail || undefined
    );
}



// Send a final confirmation email when staff mark
// the customer's lost item as returned.
async function sendReturnedConfirmationEmail(report, venue, matchingId) {

    // Let the customer know that the venue has recorded
    // their item as successfully returned.
    let message =
        "Hello,\n\n" +
        "The staff at " + venue.name +
        " have marked your lost item as successfully returned.\n\n" +

        // Include the details of the returned item so the
        // customer knows which lost report has been completed.
        "RETURN DETAILS\n" +
        "--------------------\n" +
        "Venue: " + venue.name + "\n" +
        "Item category: " + report.category + "\n";

    // Include the matching reference if one exists.
    // Older matched reports might not have this reference.
    if (matchingId !== undefined && matchingId !== null) {
        message += "Matching reference: " + matchingId + "\n";
    }

    // Explain that the lost item report is now completed.
    message +=
        "\nYour lost item report has now been completed.\n\n";

    // If the customer believes the item was incorrectly
    // marked as returned, they can contact the venue.
    if (venue.contactEmail) {
        message +=
            "If you have any questions or believe this is incorrect, " +
            "please reply directly to this email.\n\n";
    } else {
        message +=
            "If you have any questions or believe this is incorrect, " +
            "please contact the venue directly.\n\n";
    }

    // Finish the email by thanking the customer.
    message +=
        "Thank you for using Claimed.\n\n" +
        "Kind regards,\nThe Claimed Team";

    // Send the email using our existing notification service.
    // Replies will go to the venue's contact email if available.
    return notificationEmailService.sendNotificationEmail(
        report.email,
        "Claimed - Your Lost Item Has Been Returned",
        message,
        venue.contactEmail || undefined
    );
}

// Send an email when an unmatched customer report expires
// after reaching the venue's chosen retention period.
async function sendExpiryNotificationEmail(report, venue) {

    // Use the venue's retention period, or 90 days
    // if the venue has not selected a different period.
    const retentionDays = venue.retentionDays || 90;

    // Explain why the customer's report has been closed.
    let message =
        "Hello,\n\n" +
        "Your lost item report submitted to " + venue.name +
        " has reached the end of its retention period.\n\n" +

        // Include the original report details so the customer
        // knows which report has expired.
        "REPORT DETAILS\n" +
        "--------------------\n" +
        "Report reference: " + report._id + "\n" +
        "Venue: " + venue.name + "\n" +
        "Item category: " + report.category + "\n" +
        "Retention period: " + retentionDays + " days\n\n" +

        // Explain that no match was confirmed before
        // the report reached its expiry date.
        "Unfortunately, no match was confirmed during this period. " +
        "Your lost item report has now been closed.\n\n";

    // Give the customer a way to contact the venue
    // if they still need help finding their item.
    if (venue.contactEmail) {
        message +=
            "If you need further assistance, please reply " +
            "directly to this email to contact the venue.\n\n";
    } else {
        message +=
            "If you need further assistance, please contact " +
            "the venue directly.\n\n";
    }

    // Finish the email with a polite closing message.
    message +=
        "Thank you for using Claimed.\n\n" +
        "Kind regards,\nThe Claimed Team";

    // Use the existing notification service and send
    // replies to the venue's contact email if available.
    return notificationEmailService.sendNotificationEmail(
        report.email,
        "Claimed - Your Lost Item Report Has Expired",
        message,
        venue.contactEmail || undefined
    );
}

// Export all four customer email functions so they
// can be used throughout the lost item workflow.
module.exports = {
    sendReportConfirmationEmail,
    sendMatchConfirmationEmail,
    sendReturnedConfirmationEmail,
    sendExpiryNotificationEmail
};