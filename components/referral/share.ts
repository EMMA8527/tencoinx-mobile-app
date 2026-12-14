import { Linking, Platform, Share } from 'react-native';
import { invitationMessage, targetUrl, type Invitation, type LinkPlatform, type ShareTarget } from './shareLinks';

/** `opened`: the target app took over. `shared`: the system share sheet was used. `dismissed`: the person closed it. */
export type ShareOutcome = 'opened' | 'shared' | 'dismissed' | 'failed';

const platform: LinkPlatform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';

/** The system share sheet with the invitation. Closing it without choosing is not a failure and says nothing. */
export async function shareWithSystemSheet(invitation: Invitation): Promise<ShareOutcome> {
  try {
    const result = await Share.share({ message: invitationMessage(invitation) });
    return result.action === Share.dismissedAction ? 'dismissed' : 'shared';
  } catch {
    return 'failed';
  }
}

/**
 * Opens WhatsApp, Telegram or the messages app with the invitation ready. Where the app is not installed (or the
 * address cannot be opened) the system share sheet opens instead, so the person always has a way to send it.
 * `openURL` is used rather than `canOpenURL`: the latter needs every scheme declared in the iOS bundle.
 */
export async function shareToTarget(target: ShareTarget, invitation: Invitation): Promise<ShareOutcome> {
  try {
    await Linking.openURL(targetUrl(target, invitation, platform));
    return 'opened';
  } catch {
    return shareWithSystemSheet(invitation);
  }
}
