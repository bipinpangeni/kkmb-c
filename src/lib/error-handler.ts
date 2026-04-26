/**
 * Maps Firebase Auth and general error codes to user-friendly messages.
 */
export const getFriendlyErrorMessage = (error: any): string => {
  if (!error) return 'An unknown error occurred.';

  const code = error.code || error.message;

  switch (code) {
    // Firebase Auth Errors
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'This email is already registered. Try signing in instead.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/invalid-email':
      return 'The email address is not valid.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/operation-not-allowed':
      return 'Authentication is not enabled for this method.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    
    // Firestore Errors
    case 'permission-denied':
    case 'auth/permission-denied':
      return 'You do not have permission to perform this action.';
    case 'not-found':
      return 'The requested resource was not found.';
    
    // Custom/API Errors
    case 'Email service is not configured.':
      return 'The stay confirmation system is currently offline.';
    case 'Failed to send reset email.':
      return 'We couldn\'t send the recovery email. Please try again later.';

    default:
      // Handle generic message if it's already somewhat friendly
      if (typeof code === 'string' && code.length < 100 && !code.includes('/')) {
        return code;
      }
      return 'Something went wrong. Please try again.';
  }
};
