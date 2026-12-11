
const crypto = require("node:crypto");
const Venue = require("../database/schema/venue-schema");
const Account = require("../database/schema/account-schema");
// Send password reset links by email
const emailService = require("./email-service");

const sessions = new Map();

function validateRegistration(venueDetails, email, password) {
    if (!venueDetails || typeof venueDetails !== "object" ||
        Array.isArray(venueDetails) ||
        typeof email !== "string" ||
        typeof password !== "string") {
        return {
            success: false,
            message: "Invalid registration details"
        };
    }

    const requiredFields = [
        venueDetails.venueName,
        venueDetails.venueType,
        venueDetails.address,
        venueDetails.city
    ];

    if (requiredFields.some(field =>
        typeof field !== "string" || !field.trim()
    ) || !email.trim() || !password) {
        return {
            success: false,
            message: "All required fields must be filled in"
        };
    }

    if (venueDetails.eircode != null &&
        typeof venueDetails.eircode !== "string") {
        return {
            success: false,
            message: "Invalid Eircode"
        };
    }

    if (venueDetails.phone != null &&
        typeof venueDetails.phone !== "string") {
        return {
            success: false,
            message: "Invalid phone number"
        };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return {
            success: false,
            message: "Invalid email address"
        };
    }

    if (password.length < 12) {
        return {
            success: false,
            message: "Password must be at least 12 characters"
        };
    }

    return {
        success: true,
        message: "Registration details are valid"
    };
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");

    return salt + ":" + hash;
}

function verifyPassword(password, storedHash) {
    if (typeof password !== "string" ||
        typeof storedHash !== "string") {
        return false;
    }

    const parts = storedHash.split(":");

    if (parts.length !== 2) {
        return false;
    }

    try {
        const salt = parts[0];
        const originalHash = Buffer.from(parts[1], "hex");

        if (salt.length !== 32 || originalHash.length !== 64) {
            return false;
        }

        const newHash = crypto.scryptSync(password, salt, 64);

        return crypto.timingSafeEqual(originalHash, newHash);
    } catch {
        return false;
    }
}

// Register a venue and its administrator
async function registerVenue(venueDetails, email, password) {
    const validation = validateRegistration(venueDetails, email, password);

    if (!validation.success) {
        return validation;
    }

    const normalEmail = email.trim().toLowerCase();

    const existingAccount = await Account.findOne({
        email: normalEmail
    });

    if (existingAccount) {
        return {
            success: false,
            message: "Email is already registered"
        };
    }

    const venue = {
        id: crypto.randomUUID(),
        name: venueDetails.venueName.trim(),
        type: venueDetails.venueType.trim(),
        address: venueDetails.address.trim(),
        city: venueDetails.city.trim(),
        eircode: (venueDetails.eircode || "").trim(),
        phone: (venueDetails.phone || "").trim()
    };

    const admin = {
        id: crypto.randomUUID(),
        venueId: venue.id,
        email: normalEmail,
        passwordHash: hashPassword(password),
        role: "admin",
        active: true
    };

    await Venue.create(venue);

    try {
        await Account.create(admin);
    } catch (error) {
        await Venue.deleteOne({ id: venue.id });

        if (error.code === 11000) {
            return {
                success: false,
                message: "Email is already registered"
            };
        }

        throw error;
    }

    return {
        success: true,
        message: "Venue registered successfully",
        venue: venue,
        account: {
            id: admin.id,
            email: admin.email,
            role: admin.role
        }
    };
}

// Log in using an email and password
async function login(email, password) {
    if (typeof email !== "string" ||
        typeof password !== "string") {
        return {
            success: false,
            message: "Invalid email or password"
        };
    }

    const normalEmail = email.trim().toLowerCase();

    const account = await Account.findOne({
        email: normalEmail
    });

    if (!account || !account.active ||
        !verifyPassword(password, account.passwordHash)) {
        return {
            success: false,
            message: "Invalid email or password"
        };
    }

    const token = createSession(account.id);

    return {
        success: true,
        message: "Login successful",
        token: token,
        account: {
            id: account.id,
            venueId: account.venueId,
            email: account.email,
            role: account.role
        }
    };
}

// Create a staff account
async function createStaff(adminId, email, password) {
    const admin = await Account.findOne({ id: adminId });

    if (!admin || !admin.active || admin.role !== "admin") {
        return {
            success: false,
            message: "Only administrators can create staff accounts"
        };
    }

    if (typeof email !== "string" ||
        typeof password !== "string") {
        return {
            success: false,
            message: "Invalid staff details"
        };
    }

    const normalEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalEmail)) {
        return {
            success: false,
            message: "Invalid email address"
        };
    }

    if (password.length < 12) {
        return {
            success: false,
            message: "Password must be at least 12 characters"
        };
    }

    const existingAccount = await Account.findOne({
        email: normalEmail
    });

    if (existingAccount) {
        return {
            success: false,
            message: "Email is already registered"
        };
    }

    const staff = {
        id: crypto.randomUUID(),
        venueId: admin.venueId,
        email: normalEmail,
        passwordHash: hashPassword(password),
        role: "staff",
        active: true
    };

    try {
        await Account.create(staff);
    } catch (error) {
        if (error.code === 11000) {
            return {
                success: false,
                message: "Email is already registered"
            };
        }

        throw error;
    }

    return {
        success: true,
        message: "Staff account created successfully",
        account: {
            id: staff.id,
            venueId: staff.venueId,
            email: staff.email,
            role: staff.role
        }
    };
}

// View staff belonging to an administrator's venue
async function getStaff(adminId) {
    const admin = await Account.findOne({ id: adminId });

    if (!admin || !admin.active || admin.role !== "admin") {
        return {
            success: false,
            message: "Only administrators can view staff accounts"
        };
    }

    const staff = await Account.find({
        venueId: admin.venueId,
        role: "staff"
    }).select("id email role active -_id").lean();

    return {
        success: true,
        staff: staff
    };
}

// Disable a staff account
async function disableStaff(adminId, staffId) {
    const admin = await Account.findOne({ id: adminId });

    if (!admin || !admin.active || admin.role !== "admin") {
        return {
            success: false,
            message: "Only administrators can disable staff accounts"
        };
    }

    const staff = await Account.findOneAndUpdate(
        {
            id: staffId,
            venueId: admin.venueId,
            role: "staff"
        },
        { active: false }
    );

    if (!staff) {
        return {
            success: false,
            message: "Staff account not found"
        };
    }

    return {
        success: true,
        message: "Staff account disabled successfully"
    };
}

// Sessions are kept in memory for now
// Permanently delete a staff account (only staff at the admin's own venue)
async function deleteStaff(adminId, staffId) {
    const admin = await Account.findOne({ id: adminId });

    if (!admin || !admin.active || admin.role !== "admin") {
        return {
            success: false,
            message: "Only administrators can delete staff accounts"
        };
    }

    const result = await Account.deleteOne({
        id: staffId,
        venueId: admin.venueId,
        role: "staff"
    });

    if (result.deletedCount === 0) {
        return {
            success: false,
            message: "Staff account not found"
        };
    }

    return {
        success: true,
        message: "Staff account deleted successfully"
    };
}

function createSession(accountId) {
    const token = crypto.randomBytes(32).toString("hex");

    sessions.set(token, {
        accountId: accountId,
        expiresAt: Date.now() + 60 * 60 * 1000
    });

    return token;
}

async function getLoggedInUser(token) {
    if (!token) {
        return null;
    }

    const session = sessions.get(token);

    if (!session) {
        return null;
    }

    if (Date.now() >= session.expiresAt) {
        sessions.delete(token);
        return null;
    }

    const account = await Account.findOne({
        id: session.accountId,
        active: true
    });

    if (!account) {
        sessions.delete(token);
        return null;
    }

    return {
        id: account.id,
        venueId: account.venueId,
        email: account.email,
        role: account.role
    };
}

// View the administrator's venue
async function getVenue(adminId) {
    const admin = await Account.findOne({
        id: adminId,
        active: true,
        role: "admin"
    });

    if (!admin) {
        return {
            success: false,
            message: "Administrator access required"
        };
    }

    const venue = await Venue.findOne({
        id: admin.venueId
    }).select("-_id -__v").lean();

    if (!venue) {
        return {
            success: false,
            message: "Venue not found"
        };
    }

    return {
        success: true,
        venue: venue
    };
}

// Update venue details
async function updateVenue(adminId, details) {
    const admin = await Account.findOne({
        id: adminId,
        active: true,
        role: "admin"
    });

    if (!admin) {
        return {
            success: false,
            message: "Administrator access required"
        };
    }

    if (!details || typeof details !== "object" ||
        Array.isArray(details)) {
        return {
            success: false,
            message: "Invalid venue details"
        };
    }

    const fields = ["name", "type", "address", "city", "eircode", "phone", "contactEmail", "retentionDays", "locations"];
    const changes = {};

    for (const field of Object.keys(details)) {
        if (!fields.includes(field)) {
            return {
                success: false,
                message: "Cannot update field: " + field
            };
        }

        // Check the contact email before saving it.
        // Customers will reply to this address to arrange
        // a collection time with the venue's staff.
        if (field === "contactEmail") {
            if (typeof details[field] !== "string") {
                return {
                    success: false,
                    message: "Invalid contact email"
                };
            }

            // Remove extra spaces and convert the email to lowercase.
            const contactEmail = details[field].trim().toLowerCase();

            // Allow an empty address for venues that haven't set one up.
            // If an email is provided, check that the format is valid.
            if (contactEmail !== "" &&
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
                return {
                    success: false,
                    message: "Please enter a valid contact email address"
                };
            }

            // Store the checked email with the other venue changes.
            changes[field] = contactEmail;
            continue;
        }

        // Item retention is a number of days, not text, so it's checked on its own
        if (field === "retentionDays") {
            if (![30, 60, 90, 180].includes(details[field])) {
                return {
                    success: false,
                    message: "Item retention must be 30, 60, 90 or 180 days"
                };
            }
            changes[field] = details[field];
            continue;
        }

        // Locations are a list of place names, e.g. ["Main entrance", "Gate B"]
        if (field === "locations") {
            const list = details[field];

            if (!Array.isArray(list) || list.length > 50 ||
                list.some(place => typeof place !== "string" ||
                    !place.trim() || place.trim().length > 60)) {
                return {
                    success: false,
                    message: "Locations must be a list of up to 50 names, each up to 60 characters"
                };
            }

            // Trim each name and remove any duplicates
            changes[field] = [...new Set(list.map(place => place.trim()))];
            continue;
        }

        if (typeof details[field] !== "string") {
            return {
                success: false,
                message: "Invalid value for " + field
            };
        }

        if (["name", "type", "address", "city"].includes(field) &&
            !details[field].trim()) {
            return {
                success: false,
                message: field + " cannot be empty"
            };
        }

        changes[field] = details[field].trim();
    }

    const venue = await Venue.findOneAndUpdate(
        { id: admin.venueId },
        { $set: changes },
        { new: true, runValidators: true }
    ).select("-_id -__v").lean();

    if (!venue) {
        return {
            success: false,
            message: "Venue not found"
        };
    }

    return {
        success: true,
        message: "Venue details updated successfully",
        venue: venue
    };
}



 // Ask for a password reset using the account's email
async function requestPasswordReset(email) {
    const message = "If this email is registered, a password reset link has been created.";

    // Check that the user entered a valid email
    if (typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return {
            success: false,
            message: "Please enter a valid email address"
        };
    }

    // Find the account using the email address
    const account = await Account.findOne({
        email: email.trim().toLowerCase(),
        active: true
    });

    // Give the same message even if the account does not exist
    // This avoids telling people which emails are registered
    if (!account) {
        return {
            success: true,
            message: message
        };
    }

    // Create a random token for the reset link
    const token = crypto.randomBytes(32).toString("hex");

    // Hash the token before saving it in MongoDB
    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    // The reset link will expire after 15 minutes
    account.resetPasswordToken = tokenHash;
    account.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);

    await account.save();

    // Use the deployed website in production and the local
    // server during development so reset links work in both environments.
    const defaultUrl = process.env.NODE_ENV === "production"
        ? "https://claimed.dev"
        : "http://localhost:" + (process.env.PORT || 8000);

    // Allow a custom website address through the environment configuration.
    const baseUrl = process.env.PUBLIC_BASE_URL || defaultUrl;

    // Remove any trailing slash and include the secure reset token.
    const resetLink = baseUrl.replace(/\/$/, "") +
        "/reset-password.html?token=" + encodeURIComponent(token);

    // In development, show the reset link in the terminal
    if (process.env.NODE_ENV === "development") {
        console.log("DEV PASSWORD RESET LINK: " + resetLink);
    } else {
        // Send the reset link by email
        await emailService.sendPasswordResetEmail(account.email, resetLink);
    }

    return {
        success: true,
        message: message
    };
}


// Change the password using a valid reset token
async function resetPassword(token, newPassword) {

    // Check that the token and new password were provided
    if (typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token) ||
        typeof newPassword !== "string") {
        return {
            success: false,
            message: "Invalid password reset request"
        };
    }

    // Use the same minimum password length as registration
    if (newPassword.length < 12) {
        return {
            success: false,
            message: "Password must be at least 12 characters"
        };
    }

    // Hash the token so we can compare it with MongoDB
    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    // Find an active account with a matching, unexpired token
    const account = await Account.findOne({
        resetPasswordToken: tokenHash,
        resetPasswordExpires: { $gt: new Date() },
        active: true
    });

    if (!account) {
        return {
            success: false,
            message: "Reset link is invalid or has expired"
        };
    }

    // Save the new password using our existing hashing function
    // Also remove the token so the link cannot be used again
    const updated = await Account.updateOne(
        {
            _id: account._id,
            resetPasswordToken: tokenHash,
            resetPasswordExpires: { $gt: new Date() },
            active: true
        },
        {
            $set: {
                passwordHash: hashPassword(newPassword),
                resetPasswordToken: null,
                resetPasswordExpires: null
            }
        }
    );

    if (updated.modifiedCount !== 1) {
        return {
            success: false,
            message: "Reset link is invalid or has expired"
        };
    }

    // Remove any existing login sessions for this account
    for (const [sessionToken, session] of sessions) {
        if (session.accountId === account.id) {
            sessions.delete(sessionToken);
        }
    }

    return {
        success: true,
        message: "Password updated successfully. You can now log in."
    };
}


function logout(token) {
    return sessions.delete(token);
}

module.exports = {
    validateRegistration,
    hashPassword,
    verifyPassword,
    registerVenue,
    login,
    createStaff,
    getStaff,
    disableStaff,
    deleteStaff,
    createSession,
    getLoggedInUser,
    getVenue,
    updateVenue,
    requestPasswordReset,
    resetPassword,
    logout
};
