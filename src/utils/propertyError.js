export const MAX_PROPERTY_IMAGES = 10;
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
]);

const ALLOWED_IMAGE_EXT_PATTERN = /\.(jpe?g|png|gif|webp)$/i;

/**
 * Validates newly selected property image files before adding them to form state.
 * Returns { acceptedFiles, errors }.
 */
export function validateSelectedImageFiles(files, currentCount = 0, maxCount = MAX_PROPERTY_IMAGES, maxSizeBytes = MAX_IMAGE_SIZE_BYTES) {
  const acceptedFiles = [];
  const errors = [];
  const remainingSlots = Math.max(0, maxCount - currentCount);

  if (files.length > remainingSlots) {
    if (remainingSlots === 0) {
      errors.push(`Maximum ${maxCount} images allowed per upload. Remove an image to add another.`);
    } else {
      errors.push(`You can upload at most ${maxCount} images at a time. Only the first ${remainingSlots} image${remainingSlots === 1 ? '' : 's'} were kept.`);
    }
  }

  for (const file of files) {
    if (acceptedFiles.length >= remainingSlots) {
      break;
    }

    const hasValidMime = file.type ? ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase()) : false;
    const hasValidExt = file.name ? ALLOWED_IMAGE_EXT_PATTERN.test(file.name) : false;

    if (!hasValidMime && !hasValidExt) {
      errors.push(`"${file.name || 'Image'}" is not a supported format. Please use JPG, PNG, GIF, or WebP.`);
      continue;
    }

    if (typeof file.size === 'number' && file.size > maxSizeBytes) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
      errors.push(`"${file.name || 'Image'}" is ${sizeMb} MB, which exceeds the ${maxMb} MB limit per image.`);
      continue;
    }

    acceptedFiles.push(file);
  }

  return { acceptedFiles, errors };
}

/**
 * Formats an express-validator error entry into a readable message.
 */
function formatValidatorEntry(entry) {
  if (!entry) return null;
  if (typeof entry === 'string') return entry;

  const field = entry.path || entry.param;
  const rawMsg = entry.msg || entry.message;

  const fieldLabels = {
    title: 'Title',
    property_type: 'Property Type',
    address: 'Address',
    city: 'City',
    state: 'State',
    zip_code: 'Pin Code',
    reserve_price: 'Reserve Price',
    estimated_market_value: 'Estimated Market Value',
    emd: 'EMD',
    auction_date: 'Auction Date',
    application_end_date: 'Application End Date',
    area_sqft: 'Area',
    built_up_area: 'Built-Up Area',
    total_area: 'Total Area',
    floors: 'Floors',
  };

  const label = fieldLabels[field] || field;

  if (rawMsg && rawMsg !== 'Invalid value') {
    return label && !rawMsg.toLowerCase().includes(label.toLowerCase())
      ? `${label}: ${rawMsg}`
      : rawMsg;
  }

  return label ? `${label} is invalid or required.` : 'Invalid input value.';
}

/**
 * Normalizes any error from creating or updating a property into structured popup content:
 * { title: string, summary: string, messages: string[] }
 */
export function parsePropertyApiError(error, action = 'create') {
  const actionLabel = action === 'update' ? 'update' : 'create';
  const fallbackTitle = action === 'update' ? 'Could Not Update Property' : 'Could Not Create Property';

  if (!error) {
    return {
      title: fallbackTitle,
      summary: `Something went wrong while trying to ${actionLabel} the property.`,
      messages: ['Please try again in a moment.'],
    };
  }

  // Timeout or network failure (no HTTP response)
  if (error.code === 'ECONNABORTED' || /timeout/i.test(error.message || '')) {
    return {
      title: 'Upload Timed Out',
      summary: 'The request took too long to finish.',
      messages: [
        'Please check your internet connection and try again.',
        'If you selected many large photos, try uploading fewer or smaller images.',
      ],
    };
  }

  if (!error.response) {
    return {
      title: 'Network Error',
      summary: `Unable to reach the server to ${actionLabel} this property.`,
      messages: [
        'Check your mobile data or Wi-Fi connection and try again.',
      ],
    };
  }

  const { status, data } = error.response;

  if (status === 401) {
    return {
      title: 'Session Expired',
      summary: 'Your login session is no longer valid.',
      messages: ['Please sign in again and retry.'],
    };
  }

  if (status === 403) {
    return {
      title: 'Permission Denied',
      summary: `You do not have permission to ${actionLabel} properties.`,
      messages: ['Please sign in with an admin or staff account.'],
    };
  }

  if (status === 413) {
    return {
      title: 'Upload Too Large',
      summary: 'The selected images are too large to upload together.',
      messages: [
        'Try uploading fewer images or compressing large photos before trying again.',
      ],
    };
  }

  // Structured response body
  if (data && typeof data === 'object') {
    const messages = [];

    if (Array.isArray(data.errors) && data.errors.length > 0) {
      for (const entry of data.errors) {
        const formatted = formatValidatorEntry(entry);
        if (formatted && !messages.includes(formatted)) {
          messages.push(formatted);
        }
      }
      return {
        title: 'Please Check Your Details',
        summary: `The server could not ${actionLabel} this property due to invalid input:`,
        messages: messages.length > 0 ? messages : ['Please review the form fields and try again.'],
      };
    }

    const primaryMessage = typeof data.message === 'string' ? data.message.trim() : '';
    const detailMessage = typeof data.error === 'string' ? data.error.trim() : '';

    if (detailMessage && detailMessage !== primaryMessage) {
      messages.push(detailMessage);
    } else if (primaryMessage) {
      messages.push(primaryMessage);
    }

    if (messages.length > 0) {
      return {
        title: fallbackTitle,
        summary:
          primaryMessage && detailMessage && detailMessage !== primaryMessage
            ? primaryMessage
            : `We ran into an error while trying to ${actionLabel} the property:`,
        messages,
      };
    }
  }

  // Non-JSON string response (e.g., proxy HTML error page)
  if (typeof data === 'string' && data.trim()) {
    const isHtml = /<html|<body|<title/i.test(data);
    if (!isHtml) {
      return {
        title: fallbackTitle,
        summary: `The server returned an error (HTTP ${status}):`,
        messages: [data.trim().slice(0, 240)],
      };
    }
  }

  return {
    title: fallbackTitle,
    summary: `The server returned an unexpected error (HTTP ${status}).`,
    messages: ['Please try again. If the problem continues, contact support.'],
  };
}
