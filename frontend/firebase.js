// firebase.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDAwflrcfEodGHv-HuCV9DvZEm3QG9P6IY",
  authDomain: "codework-technologies.firebaseapp.com",
  projectId: "codework-technologies",
  storageBucket: "codework-technologies.firebasestorage.app",
  messagingSenderId: "580419794254",
  appId: "1:580419794254:web:9447bbee5552089a43da1f",
  measurementId: "G-MN7R4XMG02"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
