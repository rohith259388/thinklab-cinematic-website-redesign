/**
 * URL Redirection rules stored in MongoDB (`cms_redirects`).
 */

export type RedirectRule = {
  id: string;
  from: string;
  to: string;
  code: 301 | 302;
  enabled: boolean;
  note?: string;
  updatedAt: string;
};
