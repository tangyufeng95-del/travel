// Replace these values with the Web app configuration from Firebase Console.
// Firebase web config is public by design; protect data with Firebase Security Rules.
export const firebaseConfig = {
  apiKey: "AIzaSyDZm4hjZZUW8QpDCqZ5GuIbuFO6RN-BLQw",
  authDomain: "project-8282057886603694909.firebaseapp.com",
  projectId: "project-8282057886603694909",
  appId: "1:951804154989:web:6b36996c36aed6717edb64",
};

export const isFirebaseConfigured = Object.values(firebaseConfig).every(
  (value) => value && !value.startsWith("REPLACE_")
);

// Public reCAPTCHA Enterprise site key registered for this Web app in App Check.
// AI Logic enforcement requires App Check to be initialized before calling Gemini.
export const recaptchaEnterpriseSiteKey = "6LevFCkuAAAAACEIblg7bKQhvRClA98ndUfDcOll";
export const isAppCheckConfigured = !recaptchaEnterpriseSiteKey.startsWith("REPLACE_");

