const FormsToDeleteForm = require("../database/schema/forms-to-delete-schema");
const ClientForm = require("../database/schema/client-form-schema");
const StaffForm = require("../database/schema/staff-form-schema");
const cron = require("node-cron");

cron.schedule('* * * * *', () => {
    console.log('running a task every minute');
});

