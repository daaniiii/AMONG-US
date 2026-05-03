import { initializeApp, getApps } from 'firebase/app'
import { getDatabase, ref, set, get, push, update, remove, onValue, off, serverTimestamp, DataSnapshot } from 'firebase/database'

const firebaseConfig = {
  apiKey: "AIzaSyBFx9f_V7At-YY2r7iicG3VddSFg3eWl30",
  authDomain: "among-us-52ffe.firebaseapp.com",
  databaseURL: "https://among-us-52ffe-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "among-us-52ffe",
  storageBucket: "among-us-52ffe.firebasestorage.app",
  messagingSenderId: "22356281882",
  appId: "1:22356281882:web:736544ab7fcd0ddcda9fa3"
}

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
const database = getDatabase(app)

export { 
  database, 
  ref, 
  set, 
  get, 
  push, 
  update, 
  remove, 
  onValue, 
  off, 
  serverTimestamp 
}

export type { DataSnapshot }
