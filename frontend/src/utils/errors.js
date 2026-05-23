/**
 * Safely extract a user-friendly error message from an axios error.
 * Handles FastAPI 422 validation errors (where detail is an array of objects),
 * standard HTTPException details (string), network errors, etc.
 */
export const getErrorMessage = (error, fallback = 'Something went wrong') => {
  const detail = error?.response?.data?.detail;

  if (typeof detail === 'string') return detail;

  if (Array.isArray(detail)) {
    return detail
      .map(item => {
        if (typeof item === 'string') return item;
        if (item?.msg) {
          const field = Array.isArray(item.loc) ? item.loc.filter(l => l !== 'body').join('.') : '';
          return field ? `${field}: ${item.msg}` : item.msg;
        }
        return null;
      })
      .filter(Boolean)
      .join(', ') || fallback;
  }

  if (detail && typeof detail === 'object') {
    return detail.msg || detail.message || fallback;
  }

  if (error?.message) return error.message;

  return fallback;
};
