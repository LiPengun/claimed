
Have a read of all the modulation that has been done.

PROJECT PATHS SHOULD START FROM THE /backend folder, at least for now.
If you run from project root, there may be pathing errors.

Steps to get the server working.
1. Go to /backend/server.js.
2. Click compile and run in whatever IDE you are using.
3. Open a browser.
4. Type in the browser "localhost:8000" or "127.0.0.1:8000".
5. Type in "/" after to see how the file changes.
6. Type in "/staff/item/get" for full list showcase, and "/staff/item/get/1" for the first item data.

to submit a form.
From 5 onwards.
6. Click on "report an item"
7. submit a form. The schema works best on the wallet item type. Check /backend/database/schema/client-form-schema.js for the current schema
8. The submission should send the data to the database. Have a look at the database: "client_submitted_forms" using the current schema.


Dependencies:
express
mongoose
dotenv

I cannot expose my mongo server string that contains my information, and ideally no one should hard code personal information.
It's better for the project to use environment variables. Therefore,
You need to have make your own environment variables to access mongodb.
The easiest way is the make a config.env file in project root "/" or "Group19/".

Apply these variables.
Necessary variables are:
PORT=8000 // or whatever number you want.
DB_URL="url string" // mongodb string. eg "mongodb:<user_name>:<password>.mongodb.net/" This is needed for the project to connect to the mongodb server.
DB_NAME="database name" // The db I set up is named "Claimed"

DO NOT PUSH YOUR config.env FILE ONTO GITLAB. Keep your config.env file local.
This file holds your credentials for your access to the database and other personal stuff needed for the project to work.
Pushing this file onto gitlab would expose your information.

The function call in /backend/server.js dotenv.config() should automatically pick up the environmental variables in your config.env in project root.
It then injects the information into the build.
If you have problems trying to run from /, move into /backend/ so the project would work when the server.js is executed.

CHANGES:
CRUD structure has been updated a little bit.
Separates the main CRUD page into staff CRUD and client CRUD pages.
Staff has more access to CRUD, while client (or general users) will have access to limited CRUD.
Posting from submission is done.

TODO: NEED A PROPER SUBMISSION FORM FOR STAFF AS WELL.

