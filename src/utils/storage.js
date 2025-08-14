import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';

/**
 * deleteFileFromUrl(storage, url)
 * Deletes a file from Firebase Storage using its download URL.
 */
export async function deleteFileFromUrl(storage, url) {
  if (!url) return;
  try {
    // Create a reference to the file to delete
    const fileRef = ref(storage, url);
    // Delete the file
    await deleteObject(fileRef);
  } catch (error) {
    if (error.code === 'storage/object-not-found') {
      console.log('File to delete was not found, skipping.');
    } else {
      console.error('Error deleting file from storage:', error);
      // No relanzar para no detener el flujo principal (ej: borrado de documento)
    }
  }
}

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