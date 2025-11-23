import { supabase } from './supabaseClient';

/**
 * Uploads a file to a designated public Supabase storage bucket and returns its public URL.
 * @param file The file object to upload.
 * @param bucketName The name of the Supabase storage bucket. Defaults to 'site_assets'.
 * @param pathPrefix A prefix for the file path, e.g., 'products', 'avatars'. Defaults to 'public'.
 * @returns The public URL of the uploaded file.
 */
export const uploadFileAndGetUrl = async (
    file: File,
    bucketName: string = 'site_assets',
    pathPrefix: string = 'public'
): Promise<string> => {
    try {
        const fileExt = file.name.includes('.') ? file.name.substring(file.name.lastIndexOf('.') + 1).toLowerCase() : 'bin';
        const fileName = `${pathPrefix}/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
            .from(bucketName)
            .upload(fileName, file, {
                cacheControl: '3600',
                upsert: true, // Use upsert to overwrite if a file with the same name exists (unlikely with this naming scheme)
            });

        if (uploadError) {
            console.error('Supabase upload error:', uploadError);
            throw uploadError;
        }

        const { data } = supabase.storage.from(bucketName).getPublicUrl(fileName);
        
        if (!data || !data.publicUrl) {
            throw new Error('Could not get public URL for the uploaded file.');
        }

        return data.publicUrl;

    } catch (error) {
        // Log the error and re-throw it to be handled by the calling function.
        console.error('Error during file upload process:', error);
        throw error;
    }
};