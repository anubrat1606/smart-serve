const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
// In production, set FIREBASE_SERVICE_ACCOUNT env variable to the path of your service account JSON
// Or set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY env variables

let firebaseApp;

function initFirebase() {
    if (firebaseApp) return firebaseApp;

    try {
        const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT;

        if (serviceAccountPath) {
            const serviceAccount = require(serviceAccountPath);
            firebaseApp = admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
                databaseURL: process.env.FIREBASE_DATABASE_URL || `https://${serviceAccount.project_id}-default-rtdb.firebaseio.com`,
            });
        } else if (process.env.FIREBASE_PROJECT_ID) {
            firebaseApp = admin.initializeApp({
                credential: admin.credential.cert({
                    projectId: process.env.FIREBASE_PROJECT_ID,
                    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
                }),
                databaseURL: process.env.FIREBASE_DATABASE_URL || `https://${process.env.FIREBASE_PROJECT_ID}-default-rtdb.firebaseio.com`,
            });
        } else {
            // Default initialization (works with GOOGLE_APPLICATION_CREDENTIALS env)
            firebaseApp = admin.initializeApp({
                databaseURL: process.env.FIREBASE_DATABASE_URL || 'https://smartserve-default-rtdb.firebaseio.com',
            });
        }

        console.log('✅ Firebase Admin SDK initialized');
    } catch (error) {
        console.error('⚠️ Firebase Admin SDK initialization failed:', error.message);
        console.log('ℹ️ Real-time sync via Firebase will be unavailable. Socket.io will still work.');
    }

    return firebaseApp;
}

/**
 * Get Firebase Realtime Database reference
 */
function getDatabase() {
    if (!firebaseApp) initFirebase();
    if (!firebaseApp) return null;
    try {
        return admin.database();
    } catch (error) {
        console.error('Firebase database error:', error.message);
        return null;
    }
}

/**
 * Write a surplus order to Firebase RTDB for real-time sync across all dashboards
 */
async function syncOrderToFirebase(surplusData) {
    const db = getDatabase();
    if (!db) return;

    try {
        const orderRef = db.ref(`orders/${surplusData._id}`);
        await orderRef.set({
            _id: surplusData._id.toString(),
            foodItems: (surplusData.foodItems || []).map(item => ({
                name: item.name,
                quantity: item.quantity,
                unit: item.unit,
                foodType: item.foodType,
            })),
            totalQuantity: surplusData.totalQuantity || 0,
            safetyStatus: surplusData.safetyStatus || 'safe',
            status: surplusData.status || 'listed',
            classificationDetails: {
                label: surplusData.classificationDetails?.label || '',
                reason: surplusData.classificationDetails?.reason || '',
                destination: surplusData.classificationDetails?.destination || '',
                safetyScore: surplusData.classificationDetails?.safetyScore || 0,
                confidence: surplusData.classificationDetails?.confidence || 0,
            },
            kitchenId: surplusData.kitchenId?.toString() || '',
            kitchenName: surplusData.kitchenName || '',
            matchedNgoId: surplusData.matchedNgoId?.toString() || '',
            ngoName: surplusData.ngoName || '',
            biogasPlantId: surplusData.biogasPlantId?.toString() || '',
            biogasPlantName: surplusData.biogasPlantName || '',
            notes: surplusData.notes || '',
            createdAt: surplusData.createdAt ? new Date(surplusData.createdAt).toISOString() : new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        });

        console.log(`🔥 Order ${surplusData._id} synced to Firebase RTDB`);
    } catch (error) {
        console.error('Firebase sync error:', error.message);
    }
}

/**
 * Update order status in Firebase RTDB
 */
async function updateOrderStatusInFirebase(surplusId, updates) {
    const db = getDatabase();
    if (!db) return;

    try {
        const orderRef = db.ref(`orders/${surplusId}`);
        await orderRef.update({
            ...updates,
            updatedAt: new Date().toISOString(),
        });
        console.log(`🔥 Order ${surplusId} status updated in Firebase RTDB`);
    } catch (error) {
        console.error('Firebase update error:', error.message);
    }
}

/**
 * Write biogas redirection event to Firebase
 */
async function syncBiogasRedirect(surplusId, biogasData) {
    const db = getDatabase();
    if (!db) return;

    try {
        const biogasRef = db.ref(`biogas_redirections/${surplusId}`);
        await biogasRef.set({
            surplusId: surplusId.toString(),
            ...biogasData,
            timestamp: new Date().toISOString(),
        });

        // Also update the order
        await updateOrderStatusInFirebase(surplusId, {
            status: 'biogas_redirected',
            biogasPlantId: biogasData.plantId || '',
            biogasPlantName: biogasData.plantName || '',
        });

        console.log(`🔥 Biogas redirection for ${surplusId} synced to Firebase`);
    } catch (error) {
        console.error('Firebase biogas sync error:', error.message);
    }
}

module.exports = {
    initFirebase,
    getDatabase,
    syncOrderToFirebase,
    updateOrderStatusInFirebase,
    syncBiogasRedirect,
};
