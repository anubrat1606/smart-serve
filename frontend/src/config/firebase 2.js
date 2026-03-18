import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, off } from 'firebase/database';

// Firebase configuration — update these with your actual Firebase project credentials
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDEMO_KEY_REPLACE_ME',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'smartserve-demo.firebaseapp.com',
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://smartserve-demo-default-rtdb.firebaseio.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'smartserve-demo',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'smartserve-demo.appspot.com',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:000000000000:web:0000000000000000000000',
};

// Initialize Firebase
let app;
let database;

try {
    app = initializeApp(firebaseConfig);
    database = getDatabase(app);
    console.log('🔥 Firebase initialized for real-time sync');
} catch (error) {
    console.warn('⚠️ Firebase initialization failed:', error.message);
    console.log('ℹ️ App will fall back to Socket.io for real-time updates');
}

/**
 * Subscribe to all orders in Firebase RTDB
 * Returns an unsubscribe function
 */
export function subscribeToOrders(callback) {
    if (!database) {
        console.warn('Firebase not available, skipping RTDB subscription');
        return () => {};
    }

    const ordersRef = ref(database, 'orders');
    const listener = onValue(ordersRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const orders = Object.values(data).sort((a, b) =>
                new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
            );
            callback(orders);
        } else {
            callback([]);
        }
    }, (error) => {
        console.error('Firebase RTDB subscription error:', error);
    });

    // Return unsubscribe function
    return () => {
        off(ordersRef, 'value', listener);
    };
}

/**
 * Subscribe to biogas redirections
 */
export function subscribeToBiogasRedirections(callback) {
    if (!database) return () => {};

    const biogasRef = ref(database, 'biogas_redirections');
    const listener = onValue(biogasRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const redirections = Object.values(data).sort((a, b) =>
                new Date(b.timestamp) - new Date(a.timestamp)
            );
            callback(redirections);
        } else {
            callback([]);
        }
    });

    return () => {
        off(biogasRef, 'value', listener);
    };
}

/**
 * Subscribe to a specific order for detailed tracking
 */
export function subscribeToOrder(orderId, callback) {
    if (!database) return () => {};

    const orderRef = ref(database, `orders/${orderId}`);
    const listener = onValue(orderRef, (snapshot) => {
        callback(snapshot.val());
    });

    return () => {
        off(orderRef, 'value', listener);
    };
}

export { database };
export default app;
