import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PROPERTY_IMAGES,
  parsePropertyApiError,
  validateSelectedImageFiles,
} from '../src/utils/propertyError.js';

test('parsePropertyApiError formats express-validator errors array', () => {
  const result = parsePropertyApiError({
    response: {
      status: 400,
      data: {
        errors: [
          { path: 'city', msg: 'Invalid value' },
          { path: 'zip_code', msg: 'Zip code must be exactly 6 digits' },
        ],
      },
    },
  }, 'create');

  assert.equal(result.title, 'Please Check Your Details');
  assert.deepEqual(result.messages, [
    'City is invalid or required.',
    'Pin Code: Zip code must be exactly 6 digits',
  ]);
});

test('parsePropertyApiError surfaces both message and error detail from server failures', () => {
  const result = parsePropertyApiError({
    response: {
      status: 500,
      data: {
        message: 'Failed to create property',
        error: 'Failed to save image 2 of 3: timeout',
      },
    },
  }, 'create');

  assert.equal(result.title, 'Could Not Create Property');
  assert.equal(result.summary, 'Failed to create property');
  assert.deepEqual(result.messages, ['Failed to save image 2 of 3: timeout']);
});

test('parsePropertyApiError handles network and timeout errors clearly', () => {
  const timeoutErr = parsePropertyApiError({ code: 'ECONNABORTED', message: 'timeout of 30000ms exceeded' }, 'create');
  assert.equal(timeoutErr.title, 'Upload Timed Out');

  const networkErr = parsePropertyApiError({ message: 'Network Error' }, 'create');
  assert.equal(networkErr.title, 'Network Error');
});

test('parsePropertyApiError handles 413 payload too large and HTML proxy errors', () => {
  const tooLarge = parsePropertyApiError({ response: { status: 413, data: '<html>413</html>' } }, 'create');
  assert.equal(tooLarge.title, 'Upload Too Large');

  const html502 = parsePropertyApiError({ response: { status: 502, data: '<html><body>Bad Gateway</body></html>' } }, 'update');
  assert.equal(html502.title, 'Could Not Update Property');
  assert.match(html502.summary, /502/);
});

test('validateSelectedImageFiles enforces count, format, and size limits', () => {
  const files = [
    { name: 'ok.jpg', type: 'image/jpeg', size: 1024 },
    { name: 'photo.heic', type: 'image/heic', size: 1024 },
    { name: 'huge.png', type: 'image/png', size: 12 * 1024 * 1024 },
  ];

  const { acceptedFiles, errors } = validateSelectedImageFiles(files, 0, MAX_PROPERTY_IMAGES);
  assert.equal(acceptedFiles.length, 1);
  assert.equal(acceptedFiles[0].name, 'ok.jpg');
  assert.equal(errors.length, 2);
  assert.match(errors[0], /photo\.heic/);
  assert.match(errors[1], /huge\.png/);
});

test('validateSelectedImageFiles caps images against remaining slots', () => {
  const files = [
    { name: 'a.jpg', type: 'image/jpeg', size: 100 },
    { name: 'b.jpg', type: 'image/jpeg', size: 100 },
  ];
  const { acceptedFiles, errors } = validateSelectedImageFiles(files, 9, 10);
  assert.equal(acceptedFiles.length, 1);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /at most 10/i);
});
