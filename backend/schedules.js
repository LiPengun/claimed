/*
    SCHEDULES

    Main hub for all scheduling tasks.
 */
const cron = require("node-cron");
const staffFormControllers = require("./controllers/staff-form-controllers");
const clientFormControllers = require("./controllers/client-form-controllers");

async function run() {
    try {
        // Every day schedules.
        // Change to "*/10 * * * * *" for a schedule every 10 seconds.
        // Change to "0 0 * * *" for a schedule every day.
        // Change to "0 0 * * 0" for a schedule every Sunday. 0-6 for each day of the week starting Sunday.
        cron.schedule("0 0 * * *", async () => {

            // Only staff forms get sent to the other collection.
            // The venues still have the item, so we can have the option for staff to manually delete those items.
            await staffFormControllers.expireDocuments();

            // Client forms just get deteleted.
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




