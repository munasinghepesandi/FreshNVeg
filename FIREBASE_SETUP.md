# Firebase setup

## Enable admin sign-in

1. In Firebase Console, open **Authentication > Sign-in method** and enable **Email/Password**.
2. Under **Authentication > Users**, create the admin account.
3. Copy that user's UID.
4. In **Firestore Database > Data**, create an `admins` collection and a document whose ID is the UID. Add a string field `role` with value `admin`.
5. In **Firestore Database > Rules**, publish the rules from `firestore.rules`.

The app only provides admin sign-in; it does not provide public account registration. Admin documents must be created manually in Firebase Console. The rules allow public product reads and order submissions, but only listed admins can manage vegetables or read orders.

## Deploy the web app

Deploy the latest web export to Netlify after updating Firestore Rules. The `public/_redirects` file enables direct navigation to Expo Router routes such as `/manage`.
