/** UI switches only. Keep stored statuses, logs and server-side business rules intact.
 * Re-enable admin independently when internal status management resumes.
 * Customer progress remains hidden unless separately requested.
 */
export const ORDER_STATUS_UI: { admin: boolean; customer: boolean } = {
  admin: false,
  customer: false,
};
