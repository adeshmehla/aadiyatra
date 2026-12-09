/**
 * Image Upload Validation & EXIF/GPS Metadata Stripper
 * - Validates real file content via magic bytes (never trusts file extensions or Content-Type alone)
 * - Enforces max file size (default 5 MB)
 * - Strips EXIF/GPS/XMP/comment metadata from JPEG, PNG, and WebP buffers in pure Node
 * - Generates randomized storage paths under `{hotelId}/{uuid}.{ext}`
 */

import crypto from 'node:crypto';

export const MAX_HOTEL_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB (fits safely inside Vercel serverless limits after base64)

/**
 * Inspect magic bytes to identify real image MIME/extension.
 * @param {Buffer} buf
 * @returns {'jpg' | 'png' | 'webp' | null}
 */
export function detectImageType(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: RIFF....WEBP
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

/**
 * Remove APP1..APP15 (except JFIF APP0) and COM (0xFE) segments from JPEG before SOS (0xDA).
 * This removes EXIF, GPS location, camera metadata, XMP, and embedded thumbnails.
 * @param {Buffer} buf
 * @returns {Buffer}
 */
function stripJpegMetadata(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error('Invalid JPEG stream');
  }

  const chunks = [buf.subarray(0, 2)]; // SOI (FF D8)
  let offset = 2;

  while (offset + 1 < buf.length) {
    if (buf[offset] !== 0xff) {
      // Unexpected byte before SOS; append rest safely
      chunks.push(buf.subarray(offset));
      break;
    }

    // Skip padding FF bytes
    while (offset + 1 < buf.length && buf[offset + 1] === 0xff) {
      offset += 1;
    }
    if (offset + 1 >= buf.length) break;

    const marker = buf[offset + 1];

    // EOI (D9) or standalone markers (D0-D7 RST, 01 TEM)
    if (marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(buf.subarray(offset, offset + 2));
      offset += 2;
      if (marker === 0xd9) break;
      continue;
    }

    // Start of Scan (DA) — compressed entropy stream follows until EOI
    if (marker === 0xda) {
      chunks.push(buf.subarray(offset));
      break;
    }

    if (offset + 4 > buf.length) {
      throw new Error('Truncated JPEG segment');
    }

    const segmentLength = buf.readUInt16BE(offset + 2);
    if (segmentLength < 2 || offset + 2 + segmentLength > buf.length) {
      throw new Error('Malformed JPEG segment length');
    }

    const segmentEnd = offset + 2 + segmentLength;

    // Strip APP1..APP15 (E1..EF) and COM (FE); keep JFIF APP0 (E0), DQT, DHT, SOF, DRI, etc.
    const isMetadataMarker =
      (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;

    if (!isMetadataMarker) {
      chunks.push(buf.subarray(offset, segmentEnd));
    }

    offset = segmentEnd;
  }

  return Buffer.concat(chunks);
}

/**
 * Drop PNG metadata chunks (`eXIf`, `tEXt`, `zTXt`, `iTXt`, `tIME`) while preserving critical image chunks.
 * @param {Buffer} buf
 * @returns {Buffer}
 */
function stripPngMetadata(buf) {
  const sig = buf.subarray(0, 8);
  const chunks = [sig];
  let offset = 8;

  const stripTypes = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']);

  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const totalChunkLen = 12 + length;

    if (offset + totalChunkLen > buf.length) {
      throw new Error('Truncated PNG chunk');
    }

    if (!stripTypes.has(type)) {
      chunks.push(buf.subarray(offset, offset + totalChunkLen));
    }

    offset += totalChunkLen;
    if (type === 'IEND') break;
  }

  return Buffer.concat(chunks);
}

/**
 * Strip `EXIF` and `XMP ` chunks from WebP RIFF container.
 * @param {Buffer} buf
 * @returns {Buffer}
 */
function stripWebpMetadata(buf) {
  if (buf.length < 12) throw new Error('Invalid WebP');
  const frameChunks = [];
  let offset = 12;

  while (offset + 8 <= buf.length) {
    const fourCC = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const paddedSize = chunkSize + (chunkSize % 2);
    const chunkEnd = offset + 8 + paddedSize;

    if (chunkEnd > buf.length) {
      throw new Error('Malformed WebP chunk');
    }

    if (fourCC !== 'EXIF' && fourCC !== 'XMP ') {
      frameChunks.push(buf.subarray(offset, chunkEnd));
    }
    offset = chunkEnd;
  }

  const body = Buffer.concat(frameChunks);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(4 + body.length, 4);
  header.write('WEBP', 8, 'ascii');
  return Buffer.concat([header, body]);
}

/**
 * Validates file type & size, strips EXIF/location data, and returns sanitized buffer + safe random storage path.
 * @param {{ buffer: Buffer, hotelId: string, maxBytes?: number }} input
 */
export function sanitizeAndPrepareHotelImage({
  buffer,
  hotelId,
  maxBytes = MAX_HOTEL_IMAGE_BYTES,
}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { ok: false, status: 400, error: 'Image file is empty or missing.' };
  }
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      status: 400,
      error: `Image exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`,
    };
  }
  if (!/^[0-9a-f-]{36}$/i.test(String(hotelId || ''))) {
    return { ok: false, status: 400, error: 'Invalid hotel ID for storage path.' };
  }

  const detectedExt = detectImageType(buffer);
  if (!detectedExt) {
    return {
      ok: false,
      status: 400,
      error: 'Unsupported or invalid image file. Upload a valid JPEG, PNG, or WebP photo.',
    };
  }

  let cleanBuffer;
  try {
    if (detectedExt === 'jpg') cleanBuffer = stripJpegMetadata(buffer);
    else if (detectedExt === 'png') cleanBuffer = stripPngMetadata(buffer);
    else cleanBuffer = stripWebpMetadata(buffer);
  } catch (err) {
    return {
      ok: false,
      status: 400,
      error: `Could not sanitize image metadata: ${err.message}`,
    };
  }

  const mimeMap = {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };

  const storagePath = `${hotelId}/${crypto.randomUUID()}.${detectedExt}`;

  return {
    ok: true,
    ext: detectedExt,
    contentType: mimeMap[detectedExt],
    buffer: cleanBuffer,
    storagePath,
  };
}
