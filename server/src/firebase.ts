// Firebase Admin SDK — the ONLY place that touches Firestore/Auth admin
// credentials. Everything else imports `db` and `adminAuth` from here.
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { config } from "./config.js";

if (getApps().length === 0) {
  initializeApp({
    credential: cert({
      projectId: config.firebase.projectId,
      clientEmail: config.firebase.clientEmail,
      privateKey: config.firebase.privateKey,
    }),
  });
}

export const db = getFirestore();
export const adminAuth = getAuth();
