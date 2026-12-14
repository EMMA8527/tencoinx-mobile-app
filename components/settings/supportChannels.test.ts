import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSupportChannels, cleanReference, type ContactInfoLike } from './supportChannels.ts';

// Run: node --experimental-strip-types --test components/settings/supportChannels.test.ts

const info: ContactInfoLike = {
  email: 'support@example.com',
  phone: '+234 800 000 0000',
  whatsapp: '+234 800 000 0001',
  twitter: 'https://x.com/example',
};

test('cleanReference accepts plain references and rejects anything that could break a link', () => {
  assert.equal(cleanReference('TCX-01HZY.2:a_b'), 'TCX-01HZY.2:a_b');
  assert.equal(cleanReference('  TCX-1  '), 'TCX-1');
  assert.equal(cleanReference(['TCX-1', 'x']), 'TCX-1');
  assert.equal(cleanReference('a b'), null);
  assert.equal(cleanReference('x&body=hi'), null);
  assert.equal(cleanReference('x\nBcc: someone'), null);
  assert.equal(cleanReference('-leading'), null);
  assert.equal(cleanReference('A'.repeat(65)), null);
  assert.equal(cleanReference(''), null);
  assert.equal(cleanReference(undefined), null);
});

test('every channel is built, in order, from the contact details', () => {
  const channels = buildSupportChannels(info, null);
  assert.deepEqual(
    channels.map((channel) => [channel.key, channel.detail]),
    [
      ['email', 'support@example.com'],
      ['whatsapp', '+234 800 000 0001'],
      ['phone', '+234 800 000 0000'],
      ['x', '@example'],
    ],
  );
  assert.equal(channels[2].url, 'tel:+2348000000000');
  assert.equal(channels[3].url, 'https://x.com/example');
});

test('the reference goes into the email and the WhatsApp message, encoded', () => {
  const [email, whatsapp] = buildSupportChannels(info, 'TCX-1:a');
  assert.equal(
    email.url,
    'mailto:support@example.com?subject=Help%20with%20transaction%20TCX-1%3Aa&body=Transaction%20reference%3A%20TCX-1%3Aa%0A%0A',
  );
  assert.equal(
    whatsapp.url,
    'https://wa.me/2348000000001?text=Hello%2C%20I%20need%20help%20with%20transaction%20TCX-1%3Aa.',
  );
});

test('without a reference the messages are about the account', () => {
  const [email, whatsapp] = buildSupportChannels(info, null);
  assert.match(email.url, /subject=Help%20with%20my%20TENCOINX%20account&body=$/);
  assert.match(whatsapp.url, /text=Hello%2C%20I%20need%20help%20with%20my%20TENCOINX%20account\.$/);
});

test('blank, placeholder or unsafe details leave their channel out', () => {
  const channels = buildSupportChannels({ email: ' ', phone: 'N/A', whatsapp: '', twitter: 'http://x.com/insecure' }, null);
  assert.deepEqual(channels, []);
  assert.deepEqual(buildSupportChannels({ ...info, twitter: 'not a url' }, null).map((channel) => channel.key), [
    'email',
    'whatsapp',
    'phone',
  ]);
});
