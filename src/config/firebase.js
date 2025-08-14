import Constants from 'expo-constants';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAuth, initializeAuth, getReactNativePersistence, inMemoryPersistence } from 'firebase/auth';
import { getFunctions } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';

const getExtra = () => {
  const expoConfig = Constants?.expoConfig ?? Constants?.manifest;
  return expoConfig?.extra?.firebase ?? {};
};

const cfg = getExtra();

const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];

const isConfigured = requiredKeys.every((k) => {
  const v = cfg[k];
  return v && !String(v).startsWith('YOUR_') && !String(v).includes('...');
});

if (!isConfigured) {
  console.warn(
    '[firebase] Firebase config missing or placeholder in app.json > extra.firebase. ' +
      'App will run without Firebase until credentials are provided.'
  );
}

let app = null;
let auth = null;
let db = null;
let storage = null;
let functionsInstance = null;

if (isConfigured) {
  const firebaseConfig = {
    apiKey: cfg.apiKey,
    authDomain: cfg.authDomain,
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket,
    messagingSenderId: cfg.messagingSenderId,
    appId: cfg.appId,
  };

  app = getApps().length ? getApp() : initializeApp(firebaseConfig);

  // Auth en React Native: intenta AsyncStorage; si falla usa memoria; si ya está inicializado, usa getAuth(app).
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (e1) {
    try {
      auth = initializeAuth(app, { persistence: inMemoryPersistence });
    } catch (e2) {
      auth = getAuth(app);
    }
  }

  db = getFirestore(app);
  storage = getStorage(app);
  // Functions (us-central1 por defecto)
  functionsInstance = getFunctions(app, 'us-central1');
}

export { app, auth, db, storage, isConfigured, functionsInstance as functions };