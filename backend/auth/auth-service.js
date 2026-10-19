
const crypto = require("node:crypto");

// Temporary storage until we connect a database
const venues = [];
const accounts = [];
const sessions = new Map();

// Check that registration details are valid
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

// Hash a password so we never store the original password
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");

    const hash = crypto.scryptSync(password, salt, 64).toString("hex");

    return salt + ":" + hash;
}

// Check whether a password matches its stored hash
function verifyPassword(password, storedHash) {
    if (typeof password !== "string" || typeof storedHash !== "string") {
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

// Register a venue and create its administrator account
function registerVenue(venueDetails, email, password) {
    const validation = validateRegistration(
        venueDetails, email, password
    );

    if (!validation.success) {
        return validation;
    }

    const normalEmail = email.trim().toLowerCase();

    // Prevent two accounts from using the same email
    const existingAccount = accounts.find(
        account => account.email === normalEmail
    );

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

    venues.push(venue);
    accounts.push(admin);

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

// Check an administrator or staff member's login details
function login(email, password) {
    if (typeof email !== "string" || typeof password !== "string") {
        return {
            success: false,
            message: "Invalid email or password"
        };
    }

    const normalEmail = email.trim().toLowerCase();

    const account = accounts.find(
        account => account.email === normalEmail
    );

    if (!account || !account.active) {
        return {
            success: false,
            message: "Invalid email or password"
        };
    }

    if (!verifyPassword(password, account.passwordHash)) {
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

// Allow administrators to create staff accounts
function createStaff(adminId, email, password) {
    const admin = accounts.find(account => account.id === adminId);

    if (!admin || !admin.active || admin.role !== "admin") {
        return {
            success: false,
            message: "Only administrators can create staff accounts"
        };
    }

    if (typeof email !== "string" || typeof password !== "string") {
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

    const existingAccount = accounts.find(
        account => account.email === normalEmail
    );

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

    accounts.push(staff);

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

// Get staff accounts belonging to an administrator's venue
function getStaff(adminId) {
    const admin = accounts.find(account => account.id === adminId);

    if (!admin || !admin.active || admin.role !== "admin") {
        return {
            success: false,
            message: "Only administrators can view staff accounts"
        };
    }

    const staffList = accounts
        .filter(account =>
            account.venueId === admin.venueId &&
            account.role === "staff"
        )
        .map(account => ({
            id: account.id,
            email: account.email,
            role: account.role,
            active: account.active
        }));

    return {
        success: true,
        staff: staffList
    };
}

// Disable a staff account
function disableStaff(adminId, staffId) {
    const admin = accounts.find(account => account.id === adminId);

    if (!admin || !admin.active || admin.role !== "admin") {
        return {
            success: false,
            message: "Only administrators can disable staff accounts"
        };
    }

    const staff = accounts.find(account =>
        account.id === staffId &&
        account.venueId === admin.venueId &&
        account.role === "staff"
    );

    if (!staff) {
        return {
            success: false,
            message: "Staff account not found"
        };
    }

    staff.active = false;

    return {
        success: true,
        message: "Staff account disabled successfully"
    };
}

// Create a session after a successful login
function createSession(accountId) {
    const account = accounts.find(account => account.id === accountId);

    if (!account || !account.active) {
        return null;
    }

    const token = crypto.randomBytes(32).toString("hex");

    sessions.set(token, {
        accountId: account.id,
        expiresAt: Date.now() + 60 * 60 * 1000
    });

    return token;
}

// Check whether a session belongs to an active account
function getLoggedInUser(token) {
    const session = sessions.get(token);

    if (!session) {
        return null;
    }

    if (Date.now() >= session.expiresAt) {
        sessions.delete(token);
        return null;
    }

    const account = accounts.find(
        account => account.id === session.accountId
    );

    if (!account || !account.active) {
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


 // Get the venue belonging to the logged-in administrator
function getVenue(adminId) {
    const admin = accounts.find(account => account.id === adminId);

    if (!admin || !admin.active || admin.role !== "admin") {
        return {
            success: false,
            message: "Administrator access required"
        };
    }

    const venue = venues.find(venue => venue.id === admin.venueId);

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

// Allow an administrator to update their own venue details
function updateVenue(adminId, details) {
    const admin = accounts.find(account => account.id === adminId);

    if (!admin || !admin.active || admin.role !== "admin") {
        return {
            success: false,
            message: "Administrator access required"
        };
    }

    const venue = venues.find(venue => venue.id === admin.venueId);

    if (!venue) {
        return {
            success: false,
            message: "Venue not found"
        };
    }

    if (!details || typeof details !== "object" ||
        Array.isArray(details)) {
        return {
            success: false,
            message: "Invalid venue details"
        };
    }

    const fields = ["name", "type", "address", "city", "eircode", "phone"];

    for (const field of Object.keys(details)) {
        if (!fields.includes(field)) {
            return {
                success: false,
                message: "Cannot update field: " + field
            };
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
    }

    // Only update fields that the administrator provided
    for (const field of Object.keys(details)) {
        venue[field] = details[field].trim();
    }

    return {
        success: true,
        message: "Venue details updated successfully",
        venue: venue
    };
}


// Log out by deleting the session
function logout(token) {
    return sessions.delete(token);
}

// Make these functions available to other backend files

module.exports = {
    validateRegistration,
    hashPassword,
    verifyPassword,
    registerVenue,
    login,
    createStaff,
    getStaff,
    disableStaff,
    createSession,
    getLoggedInUser,
    getVenue,
    updateVenue,
    logout
};
