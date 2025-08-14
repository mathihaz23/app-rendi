import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

/**
 * uploadUri(storage, uri, path)
 * Uploads a local file URI (Expo file:// or camera result) to Firebase Storage and returns its download URL.
 */
export async function uploadUri(storage, uri, path) {
  const response = await fetch(uri);
  const blob = await response.blob();

  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, blob);
  return await getDownloadURL(storageRef);
}