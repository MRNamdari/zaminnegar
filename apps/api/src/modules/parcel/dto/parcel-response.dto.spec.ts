import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { plainToInstance } from 'class-transformer';
import { ParcelResponseDto } from './parcel-response.dto';

describe('ParcelResponseDto', () => {
  it('keeps location fields when excluding unexposed values', () => {
    const dto = plainToInstance(
      ParcelResponseDto,
      { location: { type: 'Point', coordinates: [8.685, 50.115] } },
      { excludeExtraneousValues: true },
    );

    assert.equal(dto.location.type, 'Point');
    assert.deepEqual(dto.location.coordinates, [8.685, 50.115]);
  });
});
