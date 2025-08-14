/**
 * Cloud Functions (Node 20) - Role management
 * - assignRole (https callable): Solo para usuarios con rol 'contabilidad'
 *   Permite asignar rol a otro usuario mediante:
 *     a) role explícito: 'empleado' | 'jefe' | 'contabilidad'
 *     b) code de roleCodes: valida y marca el código como usado
 *
 * Requiere:
 * - Firestore colecciones:
 *   users/{uid} -> { rol: 'empleado'|'jefe'|'contabilidad', ... }
 *   roleCodes/{code} -> { role: 'empleado'|'jefe'|'contabilidad', active: boolean, createdAt, usedBy?, usedAt? }
 */

const functions = require('firebase-functions');
const admin = require('firebase-admin');

try {
  admin.initializeApp();
} catch (e) {
  // Already initialized
}

const db = admin.firestore();

const ROLES = new Set(['empleado', 'jefe', 'contabilidad']);

async function getUserRole(uid) {
  if (!uid) return null;
  const snap = await db.collection('users').doc(uid).get();
  return snap.exists ? snap.data()?.rol || null : null;
}

exports.assignRole = functions
  .region('us-central1')
  .https.onCall(async (data, context) => {
    // Auth required
    const requesterUid = context?.auth?.uid;
    if (!requesterUid) {
      throw new functions.https.HttpsError('unauthenticated', 'Se requiere autenticación.');
    }

    // Verificar que quien llama sea contabilidad
    const requesterRole = await getUserRole(requesterUid);
    if (requesterRole !== 'contabilidad') {
      throw new functions.https.HttpsError('permission-denied', 'Solo contabilidad puede asignar roles.');
    }

    const targetUid = String(data?.targetUid || '').trim();
    const explicitRole = data?.role ? String(data.role).trim() : null;
    const code = data?.code ? String(data.code).trim() : null;

    if (!targetUid) {
      throw new functions.https.HttpsError('invalid-argument', 'Falta targetUid.');
    }

    let assignedRole = 'empleado';

    // Asignación por código (prioridad si viene code)
    if (code) {
      const codeRef = db.collection('roleCodes').doc(code);
      const codeSnap = await codeRef.get();
      if (!codeSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Código no existe.');
      }
      const codeData = codeSnap.data();
      const active = codeData?.active !== false;
      const roleFromCode = codeData?.role;
      if (!active || !ROLES.has(roleFromCode)) {
        throw new functions.https.HttpsError('failed-precondition', 'Código inválido o no activo.');
      }

      assignedRole = roleFromCode;
      // marcar como usado
      await codeRef.set(
        {
          active: false,
          usedBy: targetUid,
          usedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    } else if (explicitRole) {
      // Asignación por rol explícito
      if (!ROLES.has(explicitRole)) {
        throw new functions.https.HttpsError('invalid-argument', 'Rol inválido.');
      }
      assignedRole = explicitRole;
    } else {
      throw new functions.https.HttpsError('invalid-argument', 'Envía "role" o "code".');
    }

    // Actualizar rol del usuario destino
    await db
      .collection('users')
      .doc(targetUid)
      .set(
        {
          rol: assignedRole,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

    return { ok: true, targetUid, role: assignedRole };
  });