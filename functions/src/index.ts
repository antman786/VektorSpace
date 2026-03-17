import {setGlobalOptions} from "firebase-functions";
import {onCall, HttpsError} from "firebase-functions/v2/https";
import * as admin from "firebase-admin";

admin.initializeApp();
setGlobalOptions({maxInstances: 10});

/**
 * Callable function to grant admin role via custom claims.
 * Only existing admins can promote others.
 * Bootstrap: the first user to call this when no admins exist becomes admin.
 */
export const setAdmin = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Must be signed in.");
  }

  const targetUid = (request.data as {uid?: string}).uid || request.auth.uid;

  // Check if caller is already admin
  const callerToken = request.auth.token;
  const isCallerAdmin = callerToken.admin === true;

  if (!isCallerAdmin) {
    // Bootstrap: allow if no admins exist yet
    const allUsers = await admin.auth().listUsers(100);
    const anyAdmin = allUsers.users.some((u) => {
      return u.customClaims && u.customClaims.admin === true;
    });

    if (anyAdmin) {
      throw new HttpsError(
        "permission-denied",
        "Only admins can grant admin role."
      );
    }
    // No admins exist — bootstrap the caller as the first admin
  }

  await admin.auth().setCustomUserClaims(targetUid, {admin: true});

  return {success: true, uid: targetUid};
});

/**
 * Callable function to check if the current user is admin.
 */
export const checkAdmin = onCall(async (request) => {
  if (!request.auth) {
    return {admin: false};
  }
  return {admin: request.auth.token.admin === true};
});
