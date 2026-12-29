import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTourNarrationText,
  estimateNarrationDurationMs,
  pickPreferredFemaleSpanishVoice,
  speedToSpeechRate,
} from './tourVoice';

test('pickPreferredFemaleSpanishVoice prefers Spanish female voices over male and foreign voices', () => {
  const voices = [
    { name: 'Alex', lang: 'en-US' },
    { name: 'Microsoft Pablo - Spanish (Spain)', lang: 'es-ES' },
    { name: 'Microsoft Elvira Online (Natural) - Spanish (Spain)', lang: 'es-ES' },
    { name: 'Jorge', lang: 'es-MX' },
  ];
  const picked = pickPreferredFemaleSpanishVoice(voices, 'es-ES');
  assert.equal(
    picked?.name,
    'Microsoft Elvira Online (Natural) - Spanish (Spain)'
  );
});

test('pickPreferredFemaleSpanishVoice handles es-MX female fallback and avoids matching male inside female', () => {
  const voices = [
    { name: 'Spanish Male Voice', lang: 'es-ES' },
    { name: 'Paulina', lang: 'es-MX' },
    { name: 'English Female Voice', lang: 'en-GB' },
  ];
  const picked = pickPreferredFemaleSpanishVoice(voices, 'es-ES');
  assert.equal(picked?.name, 'Paulina');

  assert.equal(pickPreferredFemaleSpanishVoice([]), null);
});

test('pickPreferredFemaleSpanishVoice matches active translated language when provided', () => {
  const voices = [
    { name: 'Microsoft Elvira', lang: 'es-ES' },
    { name: 'Samantha', lang: 'en-US' },
  ];
  const picked = pickPreferredFemaleSpanishVoice(voices, 'en-US');
  assert.equal(picked?.name, 'Samantha');
});

test('buildTourNarrationText cleans symbols, units, and currencies into natural spoken Spanish', () => {
  const text = buildTourNarrationText({
    title: 'Check: Ya he contactado → Fondo NEGRO',
    summary: 'Solo 0,99 € / mes y 65 m².',
    howTo: 'Pulsa «Ver ofertas» para ahorrar un 23 %',
    bullets: ['Referencia ej.: RP-0001'],
  });

  assert.match(text, /Fondo NEGRO\./);
  assert.match(text, /0,99 euros al mes/);
  assert.match(text, /65 metros cuadrados/);
  assert.match(text, /23 por ciento/);
  assert.doesNotMatch(text, /→|«|»|€|m²/);
});

test('speedToSpeechRate and estimateNarrationDurationMs scale properly', () => {
  assert.ok(speedToSpeechRate('slow') < speedToSpeechRate('normal'));
  assert.ok(speedToSpeechRate('normal') < speedToSpeechRate('fast'));

  const sample = 'Hola, esta pantalla te explica el precio y los detalles del anuncio.';
  const slow = estimateNarrationDurationMs(sample, 'slow');
  const normal = estimateNarrationDurationMs(sample, 'normal');
  const fast = estimateNarrationDurationMs(sample, 'fast');
  assert.ok(slow > normal && normal > fast);
  assert.ok(normal >= 3000 && normal <= 28000);
});
