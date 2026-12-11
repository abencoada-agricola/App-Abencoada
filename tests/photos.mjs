

import assert from 'node:assert/strict';
import {isPhoto,MAX_PHOTO_LENGTH} from '../mobile/photo.js';
const photo='data:image/jpeg;base64,'+Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9','hex').toString('base64');
assert.equal(isPhoto(photo),true);assert.equal(isPhoto('data:image/svg+xml;base64,PHN2Zz4='),false);assert.equal(isPhoto(photo+'A'.repeat(MAX_PHOTO_LENGTH)),false);

console.log('Validações compartilhadas do cliente aprovadas.');
