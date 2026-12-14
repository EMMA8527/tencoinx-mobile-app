import assert from 'node:assert/strict';
import test from 'node:test';
import { invitationMessage, invitationText, targetUrl } from './shareLinks.ts';

// Run: node --test components/referral/shareLinks.test.ts

const invitation = { code: 'TX8246', link: 'https://tencoinx.com/ref/TX8246' };

test('the message names TENCOINX, carries the code and the link, and promises no income', () => {
  const message = invitationMessage(invitation);
  assert.match(message, /TENCOINX/);
  assert.ok(message.includes('TX8246'));
  assert.ok(message.endsWith(invitation.link));
  assert.doesNotMatch(message, /earn|free|bonus|reward|income|₦|\$|%|money/i);
  assert.ok(message.startsWith(invitationText(invitation)));
});

test('each target carries the whole message, encoded once', () => {
  const encoded = encodeURIComponent(invitationMessage(invitation));
  assert.equal(targetUrl('whatsapp', invitation, 'ios'), `whatsapp://send?text=${encoded}`);
  assert.equal(targetUrl('whatsapp', invitation, 'android'), `whatsapp://send?text=${encoded}`);
  assert.equal(targetUrl('whatsapp', invitation, 'web'), `https://wa.me/?text=${encoded}`);
});

test('telegram takes the link and the words apart', () => {
  const link = encodeURIComponent(invitation.link);
  const text = encodeURIComponent(invitationText(invitation));
  assert.equal(targetUrl('telegram', invitation, 'ios'), `tg://msg_url?url=${link}&text=${text}`);
  assert.equal(targetUrl('telegram', invitation, 'web'), `https://t.me/share/url?url=${link}&text=${text}`);
});

test('sms puts the body where each platform reads it', () => {
  const encoded = encodeURIComponent(invitationMessage(invitation));
  assert.equal(targetUrl('sms', invitation, 'ios'), `sms:&body=${encoded}`);
  assert.equal(targetUrl('sms', invitation, 'android'), `sms:?body=${encoded}`);
});

test('a code or link with special characters cannot break out of the query', () => {
  const odd = { code: 'A&B=1', link: 'https://x.test/ref/a?b=1&c=2#f' };
  const url = targetUrl('whatsapp', odd, 'android');
  assert.equal(url.split('?').length, 2);
  assert.equal(url.split('&').length, 1);
});
