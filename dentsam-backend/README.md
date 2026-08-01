# Dentsam for Dental Diseases Detection 

<br/>

## Used Technologies
* [NodeJS](https://nodejs.org/)
* [ExpressJS](https://www.expresjs.org/)
* [MongoDB](https://www.mongodb.com/)
* [Mongoose ODM](https://mongoosejs.com/) 
* [Firebase](https://firebase.google.com/)
* [JSON Web Token](https://jwt.io/)
* [Nodemailer](https://nodemailer.com/)
* [Bcrypt.js](https://www.npmjs.com/package/bcrypt)
* [Multer](https://www.npmjs.com/package/multer)
* [joi](https://joi.dev/)

<br/>

## Google OAuth Setup

To use Google sign-in locally, add this exact redirect URI in the Google Cloud Console:

`http://localhost:4001/api/auth/google/callback`

The backend also expects these local environment values:

* `BACKEND_BASE_URL=http://localhost:4001`
* `FRONTEND_URL=http://localhost:4000`
* `CLIENT_ID` and `CLIENT_SECRET` from your Google OAuth client

If the app is in Google OAuth testing mode, make sure the signing-in Google account is added as a test user.


