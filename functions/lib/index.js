"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendExternalNotification = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
admin.initializeApp();
// Sends a push notification via Expo Push API to the user's stored expoPushToken
exports.sendExternalNotification = functions.https.onRequest(async (req, res) => {
    try {
        // Basic CORS headers; adjust origins as needed
        res.set('Access-Control-Allow-Origin', '*');
        res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.set('Access-Control-Allow-Headers', 'Content-Type, x-api-key');
        if (req.method === 'OPTIONS') {
            res.status(204).send('');
            return;
        }
        if (req.method !== 'POST') {
            res.status(405).send('Method Not Allowed');
            return;
        }
        // Require API key for security
        const apiKey = functions.config()?.fintrack?.api_key;
        const providedKey = req.header('x-api-key') || '';
        if (apiKey && providedKey !== apiKey) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { uid, title, body, data } = req.body;
        if (!uid || !title || !body) {
            res.status(400).json({ error: 'Missing uid, title, or body' });
            return;
        }
        const db = admin.firestore();
        const userDoc = await db.collection('users').doc(uid).get();
        const expoPushToken = userDoc.get('expoPushToken');
        if (!expoPushToken) {
            res.status(404).json({ error: 'No expoPushToken found for user' });
            return;
        }
        const message = {
            to: expoPushToken,
            title,
            body,
            data,
            sound: 'default',
            priority: 'high',
        };
        const response = await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(message),
        });
        const json = await response.json();
        res.status(200).json(json);
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to send notification', details: e?.message });
    }
});
//# sourceMappingURL=index.js.map