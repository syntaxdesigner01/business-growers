<?php
declare(strict_types=1);

namespace App\Support;

use App\Http\HttpException;

/** Saves an uploaded JPEG/PNG to public/assets/img/<dir>/ and returns its served path. */
final class Uploads
{
    /** @param string $dir e.g. 'staff' or 'customers' — the subfolder under public/assets/img */
    public static function storePhoto(string $dir, string $field = 'photo'): ?string
    {
        $file = $_FILES[$field] ?? null;
        if ($file === null || $file['error'] === UPLOAD_ERR_NO_FILE) {
            return null;
        }
        if ($file['error'] !== UPLOAD_ERR_OK) {
            throw HttpException::badRequest('The photo failed to upload. Try again.');
        }
        if ($file['size'] > 2 * 1024 * 1024) {
            throw HttpException::badRequest('The photo is too large — keep it under 2MB.');
        }
        $mime = mime_content_type($file['tmp_name']);
        $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png'][$mime] ?? null;
        if ($ext === null) {
            throw HttpException::badRequest('The photo must be a JPEG or PNG image.');
        }
        $webRoot = $_SERVER['DOCUMENT_ROOT'] ?? (dirname(__DIR__, 2) . '/public');
        $target  = $webRoot . '/assets/img/' . $dir;
        if (!is_dir($target)) {
            mkdir($target, 0775, true);
        }
        $name = bin2hex(random_bytes(16)) . '.' . $ext;
        if (!move_uploaded_file($file['tmp_name'], $target . '/' . $name)) {
            throw HttpException::badRequest('The photo failed to save. Try again.');
        }
        return '/assets/img/' . $dir . '/' . $name;
    }
}
