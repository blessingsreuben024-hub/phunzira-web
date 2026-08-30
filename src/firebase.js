
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import{getfirestore}from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
 apiKey: "AIzaSyBBVkPELZsZ2BDw5Sh7usLKUAjZOWpmtIs",
 authDomain: "phunzira-f57b8.firebaseapp.com",
 projectId: "phunzira-f57b8",
 storageBucket: "phunzira-f57b8.firebasestorage.app",
 messagingSenderId: "528008042939",
 appId: "1:528008042939:web:ba5d8b636e40af69a2cc9e"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db=getfirestore(app);

export default app;
export {db};