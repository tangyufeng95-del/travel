import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0';

// The demo keeps Firebase Authentication but deliberately does not initialize
// Firebase AI Logic, so using the sample flow cannot consume Gemini quota.
export async function createFirebaseServices() {
  if (!isFirebaseConfigured) {
    throw Error('請先在 src/firebase-config.js 填入 Firebase Web app 設定。');
  }

  const [{ initializeApp }, authSdk] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = authSdk.getAuth(app);
  const provider = new authSdk.GoogleAuthProvider();

  const firebaseAuth = {
    ready: new Promise(resolve => {
      let stop = () => {};
      stop = authSdk.onAuthStateChanged(auth, user => {
        stop();
        resolve(user);
      });
    }),
    currentUser: () => auth.currentUser,
    signIn: async () => (await authSdk.signInWithPopup(auth, provider)).user,
    signOut: () => authSdk.signOut(auth),
  };

  return {
    auth: firebaseAuth,
    ai: null,
    routes: null,
    firebaseEnabled: true,
    firebaseAIEnabled: false,
  };
}
