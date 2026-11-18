/*
    SCHEDULES

    Main hub for all scheduling tasks.
 */
const cron = require("node-cron");
const staffFormControllers = require("./controllers/staff-form-controllers");
const clientFormControllers = require("./controllers/client-form-controllers");

async function run() {
    try {
        // Every week schedules. Change to "*/10 * * * * *" for a schedule every 10 seconds.
        cron.schedule("*/10 * * * * *", async () => {

            // Only staff forms get sent to another collection.
            // The venues still have the item, so we can have the option for staff to manually delete those items.
            await staffFormControllers.expireDocuments();

            await clientFormControllers.scheduledDeletion();
        });

    }
    catch (error) {
        console.log(error);
    }
}

module.exports = {
    run
}




