// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { initializeFirestore, CACHE_SIZE_UNLIMITED } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC8G4BR6qwcOUR0bE9e7JKoO29MMWTNjDk",
  authDomain: "bholaro-79613597-f2628.firebaseapp.com",
  projectId: "bholaro-79613597-f2628",
  storageBucket: "bholaro-79613597-f2628.firebasestorage.app",
  messagingSenderId: "250283264117",
  appId: "1:250283264117:web:c854d0a1f3c9acc8eb103c"
};

export const isFirebaseConfigured = true;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = initializeFirestore(app, {
  cacheSizeBytes: CACHE_SIZE_UNLIMITED
});

const googleProvider = new GoogleAuthProvider();

export { auth, db, googleProvider };