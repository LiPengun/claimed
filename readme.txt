
There are resources online for downloading and using repositories.
I can help with explaining commits, pushes and merges.
Text me if you need help.

PROJECT PATHS START FROM THE /backend folder.
If you run from project root, there may be pathing errors.

Steps to get the server working.
1. Go to /backend/server.js.
2. Click compile and run in whatever IDE you are using.
3. Open a browser.
4. Type in the browser "localhost:8000" or "127.0.0.1:8000".
5. Type in "/" after to see how the file changes.
6. Type in "/item/get" for full list showcase, and "/item/get/1" for the first item data.


Dependencies:
express
mongoose
dotenv

I cannot expose my mongo server string that contains my information, so that would mean
You need to have make your own environment variables to access mongodb.
The easiest way is the make a config.env file in project root, and apply these variables

Necessary variables are:
PORT=8000 // or whatever number you want.
DB_URL // mongodb string. eg "mongodb:<user_name>:<password>.mongodb.net/" This is needed for the project to connect to the mongodb server.
DB_NAME // The db I set up is named "Claimed"

