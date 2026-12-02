import 'server-only';
import { draftMode } from 'next/headers';

import { CMS_CONTENT_ROLES, hasRole } from '@/lib/access';
import { getCurrentUser } from '@/lib/auth';

/**
 * Post preview from /cms.
 *
 * The Preview button in the post editor (Posts `admin.preview`, URL built in
 * preview-url.ts) opens `/api/preview`, which checks the editor's session, turns
 * on Next's draft mode and redirects to the post. The post page then loads the
 * latest saved version (a never-published draft, or unpublished edits to a live
 * post) instead of the published one.
 *
 * Two keys are needed to see a draft: the draft-mode cookie AND an active staff
 * session with a content role, re-checked against the database on every request.
 * The cookie alone shows nothing but published content, so a leaked cookie or a
 * suspended editor sees what the public sees.
 */
export async function canSeeDrafts(): Promise<boolean> {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return false;
  const user = await getCurrentUser();
  return !!user && user.status === 'active' && hasRole(user, CMS_CONTENT_ROLES);
}
